"use client";

import { HOSTED_COUNTRY_SLUGS } from "./hostedCountries";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import {
  type RegionItem,
  defaultRegion,
  defaultRegionFor,
  COUNTRY_SLUG_TO_CODE,
  getCountrySlugByCode,
} from "./regions";
import { resolveCountryFromHost } from "@/lib/country/CountryContext";
import {
  type CountryCode,
  COUNTRIES,
  getCountryInfo,
  getCountryDisplayName,
} from "./countries";
import { useLocale } from "@/lib/i18n/LocaleContext";
import {
  getLocalizedAddress,
  getLocalizedShortAddress,
  getLocalizedSidoList,
  getLocalizedGunguList,
  getLocalizedDongList,
  formatRegionDisplay,
  romanizeKoreanRegion,
  getRegionCategoryHeaders,
  getRegionUIText,
} from "./regionLocalization";

interface RegionContextType {
  selectedRegion: RegionItem;
  setRegion: (region: RegionItem) => void;
  isModalOpen: boolean;
  openModal: () => void;
  closeModal: () => void;
  formattedRegion: string;
  shortRegionText: string;
}

const RegionContext = createContext<RegionContextType | null>(null);

const REGION_STORAGE_KEY = "life_help_selected_region";
const REGION_CHANGE_EVENT = "life_help_region_change";

let cachedRegion: RegionItem | null = null;

export function getDomainCountryCode(initialCountry?: string | null): CountryCode {
  if (typeof window !== "undefined") {
    const params = new URLSearchParams(window.location.search);
    const qCountry = params.get("country")?.toLowerCase();
    if (qCountry && COUNTRY_SLUG_TO_CODE[qCountry]) {
      return COUNTRY_SLUG_TO_CODE[qCountry];
    }
    const hostCountry = resolveCountryFromHost(window.location.hostname)?.toLowerCase();
    if (hostCountry && COUNTRY_SLUG_TO_CODE[hostCountry]) {
      return COUNTRY_SLUG_TO_CODE[hostCountry];
    }
  }
  const slug = initialCountry?.toLowerCase();
  if (slug && COUNTRY_SLUG_TO_CODE[slug]) {
    return COUNTRY_SLUG_TO_CODE[slug];
  }
  return "KR";
}

export function buildCountryPortalUrl(targetCountry: CountryCode): string | null {
  if (typeof window === "undefined") return null;
  const targetSlug = getCountrySlugByCode(targetCountry);
  if (!HOSTED_COUNTRY_SLUGS.has(targetSlug)) return null; // region-data-only country: stay on the current host
  const { hostname, pathname, search, hash } = window.location;
  const lowerHost = hostname.toLowerCase();

  // Production *.life.help or bare life.help
  if (lowerHost === "life.help" || lowerHost.endsWith(".life.help")) {
    const portalMatch = lowerHost.match(/^(tech|chat|sys)\.[a-z0-9-]+\.life\.help$/);
    const portalPrefix = portalMatch ? `${portalMatch[1]}.` : "";
    const params = new URLSearchParams(search);
    params.delete("country");
    const cleanSearch = params.toString() ? `?${params.toString()}` : "";
    return `https://${portalPrefix}${targetSlug}.life.help${pathname}${cleanSearch}${hash}`;
  }

  // Localhost / preview (*.workers.dev): switch via ?country=<slug>
  const url = new URL(window.location.href);
  url.searchParams.set("country", targetSlug);
  return url.toString();
}

function readCookieRegion(domainCountry?: CountryCode): RegionItem | null {
  if (typeof document === "undefined") return null;
  try {
    const match = document.cookie.match(/(?:^|;\s*)user-region=([^;]+)/);
    if (!match) return null;
    const parsed = JSON.parse(decodeURIComponent(match[1]));
    if (parsed && parsed.sido && (!domainCountry || parsed.country === domainCountry)) {
      return parsed;
    }
  } catch {
    // ignore
  }
  return null;
}

// A saved region is usable on this domain if it belongs to it, or to a region-data-only country (no host of its own to switch to).
function regionFitsDomain(c: string | undefined, domainCountry?: CountryCode): boolean {
  return !domainCountry || !c || c === domainCountry || !HOSTED_COUNTRY_SLUGS.has(getCountrySlugByCode(c));
}

function getClientRegionSnapshot(domainCountry?: CountryCode): RegionItem {
  if (cachedRegion && regionFitsDomain(cachedRegion.country, domainCountry)) {
    return cachedRegion;
  }
  try {
    if (domainCountry) {
      const countrySaved = localStorage.getItem(`${REGION_STORAGE_KEY}_${domainCountry}`);
      if (countrySaved) {
        const parsed = JSON.parse(countrySaved);
        if (parsed && parsed.sido && (!parsed.country || parsed.country === domainCountry)) {
          cachedRegion = parsed;
          return parsed;
        }
      }
      const cookieRegion = readCookieRegion(domainCountry);
      if (cookieRegion) {
        cachedRegion = cookieRegion;
        return cookieRegion;
      }
    }
    const saved = localStorage.getItem(REGION_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.sido && regionFitsDomain(parsed.country, domainCountry)) {
        cachedRegion = parsed;
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  const fallback = defaultRegionFor(domainCountry || "KR");
  cachedRegion = fallback;
  return fallback;
}

export function RegionProvider({
  children,
  initialCountry,
}: {
  children: React.ReactNode;
  initialCountry?: string | null;
}) {
  const domainCountryCode = useMemo(
    () => getDomainCountryCode(initialCountry),
    [initialCountry]
  );
  const fallbackRegion = defaultRegionFor(domainCountryCode);

  const [selectedRegion, setSelectedRegion] = useState<RegionItem>(fallbackRegion);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const active = getDomainCountryCode(initialCountry);
    const region = getClientRegionSnapshot(active);
    setSelectedRegion(region);
  }, [initialCountry]);

  useEffect(() => {
    const handleStorage = () => {
      cachedRegion = null;
      const region = getClientRegionSnapshot(domainCountryCode);
      setSelectedRegion(region);
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener(REGION_CHANGE_EVENT, handleStorage);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(REGION_CHANGE_EVENT, handleStorage);
    };
  }, [domainCountryCode]);

  const { locale, isBilingual, script } = useLocale();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const openModal = useCallback(() => setIsModalOpen(true), []);
  const closeModal = useCallback(() => setIsModalOpen(false), []);

  const setRegion = useCallback((newRegion: RegionItem) => {
    cachedRegion = newRegion;
    setSelectedRegion(newRegion);
    try {
      localStorage.setItem(REGION_STORAGE_KEY, JSON.stringify(newRegion));
      if (newRegion.country) {
        localStorage.setItem(`${REGION_STORAGE_KEY}_${newRegion.country}`, JSON.stringify(newRegion));
      }
      if (typeof document !== "undefined") {
        const host = window.location.hostname.toLowerCase();
        const domainAttr = host === "life.help" || host.endsWith(".life.help") ? "; domain=.life.help" : "";
        document.cookie = `user-region=${encodeURIComponent(JSON.stringify(newRegion))}; path=/; max-age=31536000; SameSite=Lax${domainAttr}`;
      }
      window.dispatchEvent(new Event(REGION_CHANGE_EVENT));
    } catch {
      // ignore
    }
  }, []);

  const formattedRegion = getLocalizedAddress(selectedRegion, locale, isBilingual, script);
  const shortRegionText = getLocalizedShortAddress(selectedRegion, locale, isBilingual, script);

  return (
    <RegionContext.Provider
      value={{
        selectedRegion,
        setRegion,
        isModalOpen,
        openModal,
        closeModal,
        formattedRegion,
        shortRegionText,
      }}
    >
      {children}
      <RegionSelectorModal
        isOpen={isModalOpen}
        onClose={closeModal}
        currentRegion={selectedRegion}
        domainCountryCode={domainCountryCode}
        onSelect={(r) => {
          setRegion(r);
          closeModal();
        }}
      />
    </RegionContext.Provider>
  );
}

export function useRegion(): RegionContextType {
  const ctx = useContext(RegionContext);
  if (!ctx) {
    return {
      selectedRegion: defaultRegion,
      setRegion: () => {},
      isModalOpen: false,
      openModal: () => {},
      closeModal: () => {},
      formattedRegion: `${defaultRegion.sido} ${defaultRegion.gungu} ${defaultRegion.dong}`,
      shortRegionText: `${defaultRegion.gungu} ${defaultRegion.dong}`,
    };
  }
  return ctx;
}

/**
 * Interactive 4-step Region Selector Modal:
 * Step 0: 국가 (Country - KR, VN, CN, TW, JP, PH, ID)
 * Step 1: 시·도 / Province / State
 * Step 2: 시·군·구 / District / City
 * Step 3: 읍·면·동 / Ward / Barangay / Village + Write-in
 */
function RegionSelectorModal({
  isOpen,
  onClose,
  currentRegion,
  domainCountryCode,
  onSelect,
}: {
  isOpen: boolean;
  onClose: () => void;
  currentRegion: RegionItem;
  domainCountryCode: CountryCode;
  onSelect: (region: RegionItem) => void;
}) {
  const { locale, isBilingual, script } = useLocale();

  const [country, setCountry] = useState<CountryCode>(() => {
    return currentRegion.country || domainCountryCode || "KR";
  });
  const [sido, setSido] = useState<string>(currentRegion.sido);
  const [gungu, setGungu] = useState<string>(currentRegion.gungu);
  const [dong, setDong] = useState<string>(currentRegion.dong);
  const [customDong, setCustomDong] = useState<string>("");

  const sidoColRef = React.useRef<HTMLDivElement>(null);
  const gunguColRef = React.useRef<HTMLDivElement>(null);
  const dongColRef = React.useRef<HTMLDivElement>(null);

  // Sync state with currentRegion & domainCountryCode when modal opens
  React.useEffect(() => {
    if (isOpen) {
      const initialCountry =
        currentRegion.country || domainCountryCode || "KR";
      setCountry(initialCountry);

      if (currentRegion.country === initialCountry && currentRegion.sido) {
        setSido(currentRegion.sido);
        setGungu(currentRegion.gungu);
        setDong(currentRegion.dong);
      } else {
        const def = defaultRegionFor(initialCountry);
        setSido(def.sido);
        setGungu(def.gungu);
        setDong(def.dong);
      }
      setCustomDong("");
    }
  }, [isOpen, currentRegion, domainCountryCode]);

  const countryInfo = useMemo(() => getCountryInfo(country), [country]);
  const sidoList = useMemo(() => getLocalizedSidoList(locale, isBilingual, country, script), [locale, isBilingual, country, script]);
  const gunguList = useMemo(() => getLocalizedGunguList(sido, locale, isBilingual, country, script), [sido, locale, isBilingual, country, script]);
  const dongList = useMemo(() => getLocalizedDongList(sido, gungu, locale, isBilingual, country, script), [sido, gungu, locale, isBilingual, country, script]);
  const categoryHeaders = useMemo(() => getRegionCategoryHeaders(locale, isBilingual), [locale, isBilingual]);

  // Country sorting: Default domain country at the top, others sorted in dictionary order of current locale
  const sortedCountries = useMemo(() => {
    const topCountryCode = domainCountryCode || country || "KR";
    const top = COUNTRIES.find((c) => c.code === topCountryCode) || COUNTRIES[0];
    const others = COUNTRIES.filter((c) => c.code !== top.code).slice().sort((a, b) => {
      const nameA = getCountryDisplayName(a, locale);
      const nameB = getCountryDisplayName(b, locale);
      return nameA.localeCompare(nameB, locale);
    });
    return [top, ...others];
  }, [domainCountryCode, country, locale]);

  if (!isOpen) return null;

  const handleCountryClick = (newCountry: CountryCode) => {
    if (newCountry === country) return;
    setCountry(newCountry);
    const newSidos = getLocalizedSidoList(locale, isBilingual, newCountry, script);
    if (newSidos.length > 0) {
      const firstSido = newSidos[0].key;
      setSido(firstSido);
      const newGungus = getLocalizedGunguList(firstSido, locale, isBilingual, newCountry, script);
      if (newGungus.length > 0) {
        const firstGungu = newGungus[0].key;
        setGungu(firstGungu);
        const newDongs = getLocalizedDongList(firstSido, firstGungu, locale, isBilingual, newCountry, script);
        setDong(newDongs[0]?.key || "");
      } else {
        setGungu("");
        setDong("");
      }
    } else {
      setSido("");
      setGungu("");
      setDong("");
    }
    setCustomDong("");
    sidoColRef.current?.scrollTo({ top: 0 });
    gunguColRef.current?.scrollTo({ top: 0 });
    dongColRef.current?.scrollTo({ top: 0 });
  };

  const handleSidoClick = (sidoName: string) => {
    setSido(sidoName);
    const newGungus = getLocalizedGunguList(sidoName, locale, isBilingual, country, script);
    if (newGungus.length > 0) {
      const firstGungu = newGungus[0].key;
      setGungu(firstGungu);
      const newDongs = getLocalizedDongList(sidoName, firstGungu, locale, isBilingual, country, script);
      setDong(newDongs[0]?.key || "");
    } else {
      setGungu("");
      setDong("");
    }
    setCustomDong("");
    gunguColRef.current?.scrollTo({ top: 0 });
    dongColRef.current?.scrollTo({ top: 0 });
  };

  const handleGunguClick = (gunguName: string) => {
    setGungu(gunguName);
    const newDongs = getLocalizedDongList(sido, gunguName, locale, isBilingual, country, script);
    if (newDongs.length > 0) {
      setDong(newDongs[0].key);
    } else {
      setDong("");
    }
    setCustomDong("");
    dongColRef.current?.scrollTo({ top: 0 });
  };

  const handleDongClick = (dongName: string) => {
    setDong(dongName);
    setCustomDong("");
  };

  const handleConfirm = () => {
    const finalDong = customDong.trim() ? customDong.trim() : (dong || "");
    onSelect({
      country,
      sido: sido || "",
      gungu: gungu || "",
      dong: finalDong,
    });
    if (country !== domainCountryCode) {
      const targetUrl = buildCountryPortalUrl(country);
      if (targetUrl) {
        window.location.assign(targetUrl);
      }
    }
  };

  const selectedSidoObj = sidoList.find((s) => s.key === sido);
  const selectedGunguObj = gunguList.find((g) => g.key === gungu);
  const selectedDongObj = dongList.find((d) => d.key === dong);

  const previewSido = selectedSidoObj ? selectedSidoObj.display : sido;
  const previewGungu = selectedGunguObj ? selectedGunguObj.display : gungu;
  const previewDong = customDong.trim()
    ? (country === "KR"
        ? formatRegionDisplay(
            customDong.trim(),
            romanizeKoreanRegion(customDong.trim()),
            customDong.trim(),
            locale,
            isBilingual
          )
        : customDong.trim())
    : selectedDongObj
    ? selectedDongObj.display
    : dong;

  const countryDisplayName = getCountryDisplayName(countryInfo, locale);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
      <div
        className="relative flex max-h-[90vh] w-full max-w-4xl lg:max-w-5xl flex-col rounded-2xl bg-white shadow-2xl overflow-hidden"
        role="dialog"
        aria-modal="true"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900">
              {getRegionUIText("selectLocation", locale, isBilingual)}
            </h3>
            <p className="text-xs text-slate-500 whitespace-pre-line">
              {getRegionUIText("selectDescription", locale, isBilingual)}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Current Selected Preview Badge */}
        <div className="bg-blue-50/80 px-6 py-3 border-b border-blue-100 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-blue-900 overflow-x-auto whitespace-nowrap py-0.5">
            <span>📍</span>
            <span>
              {countryInfo.flag} {countryDisplayName} {previewSido ? `> ${previewSido}` : ""} {previewGungu ? `> ${previewGungu}` : ""} {previewDong ? `> ${previewDong}` : ""}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0 ml-2">
            {country !== domainCountryCode && HOSTED_COUNTRY_SLUGS.has(getCountrySlugByCode(country)) && (
              <span className="rounded-full bg-blue-700 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-2xs">
                🌐 {getCountrySlugByCode(country)}.life.help ↗
              </span>
            )}
            <span className="text-xs text-blue-700 font-semibold">
              {getRegionUIText("selecting", locale, isBilingual)}
            </span>
          </div>
        </div>

        {/* 4-Column Selector Body with independent per-column vertical scroll and horizontal scroll on narrow screens */}
        <div className="overflow-x-auto overflow-y-hidden flex-1 min-h-0 flex flex-col">
          <div className="grid grid-cols-4 min-w-[620px] md:min-w-full flex-1 min-h-0 h-full divide-x divide-slate-200 text-sm">
            {/* Column 1: 국가 (Country) */}
            <div className="h-full min-h-0 overflow-y-auto p-2 bg-slate-100/70">
              <div className="px-2 py-1.5 text-xs font-bold text-slate-500 uppercase">
                {categoryHeaders.countryTitle}
              </div>
              <div className="mt-1 space-y-1">
                {sortedCountries.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => handleCountryClick(c.code)}
                    className={`w-full rounded-lg px-2.5 py-2 text-left text-xs font-bold transition sm:text-sm flex items-center gap-2 cursor-pointer ${
                      country === c.code
                        ? "bg-blue-800 text-white shadow-xs"
                        : "text-slate-700 hover:bg-slate-200"
                    }`}
                  >
                    <span className="text-base">{c.flag}</span>
                    <span className="truncate">{getCountryDisplayName(c, locale)}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Column 2: 1단계 (시·도 / Province / State) */}
            <div ref={sidoColRef} className="h-full min-h-0 overflow-y-auto p-2 bg-slate-50">
              <div className="px-2 py-1.5 text-xs font-bold text-slate-500 uppercase truncate">
                {country === "KR" ? categoryHeaders.sidoTitle : countryInfo.level1Category}
              </div>
              <div className="mt-1 space-y-1">
                {sidoList.map((s) => (
                  <button
                    key={s.key}
                    type="button"
                    onClick={() => handleSidoClick(s.key)}
                    className={`w-full rounded-lg px-2.5 py-2 text-left text-xs font-bold transition sm:text-sm truncate cursor-pointer ${
                      sido === s.key
                        ? "bg-blue-700 text-white shadow-xs"
                        : "text-slate-700 hover:bg-slate-200"
                    }`}
                    title={s.display}
                  >
                    {s.display}
                  </button>
                ))}
              </div>
            </div>

            {/* Column 3: 2단계 (시·군·구 / District / City) */}
            <div ref={gunguColRef} className="h-full min-h-0 overflow-y-auto p-2 bg-white">
              <div className="px-2 py-1.5 text-xs font-bold text-slate-500 uppercase truncate">
                {country === "KR" ? categoryHeaders.gunguTitle : countryInfo.level2Category}
              </div>
              <div className="mt-1 space-y-1">
                {gunguList.map((g) => (
                  <button
                    key={g.key}
                    type="button"
                    onClick={() => handleGunguClick(g.key)}
                    className={`w-full rounded-lg px-2.5 py-2 text-left text-xs font-bold transition sm:text-sm truncate cursor-pointer ${
                      gungu === g.key
                        ? "bg-blue-600 text-white shadow-xs"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                    title={g.display}
                  >
                    {g.display}
                  </button>
                ))}
              </div>
            </div>

            {/* Column 4: 3단계 (읍·면·동 / Ward / Barangay / Village) */}
            <div ref={dongColRef} className="h-full min-h-0 overflow-y-auto p-2 bg-slate-50/50">
              <div className="px-2 py-1.5 text-xs font-bold text-slate-500 uppercase truncate">
                {country === "KR" ? categoryHeaders.dongTitle : countryInfo.level3Category}
              </div>
              <div className="mt-1 space-y-1">
                {dongList.map((d) => (
                  <button
                    key={d.key}
                    type="button"
                    onClick={() => handleDongClick(d.key)}
                    className={`w-full rounded-lg px-2.5 py-2 text-left text-xs font-bold transition sm:text-sm truncate cursor-pointer ${
                      dong === d.key && !customDong
                        ? "bg-blue-600 text-white shadow-xs"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                    title={d.display}
                  >
                    {d.display}
                  </button>
                ))}
              </div>

              {/* Direct write-in dong option */}
              <div className="mt-4 border-t border-slate-200 pt-3 px-1">
                <label className="block text-[11px] font-bold text-slate-500">
                  {getRegionUIText("typeTown", locale, isBilingual)}
                </label>
                <input
                  type="text"
                  value={customDong}
                  onChange={(e) => setCustomDong(e.target.value)}
                  placeholder={getRegionUIText("townPlaceholder", locale, isBilingual)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-xs font-medium text-slate-800 outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 sm:text-sm cursor-pointer"
          >
            {getRegionUIText("cancel", locale, isBilingual)}
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            className="rounded-xl bg-blue-700 px-6 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-800 sm:text-sm cursor-pointer"
          >
            {getRegionUIText("confirmLocation", locale, isBilingual)}
          </button>
        </div>
      </div>
    </div>
  );
}


