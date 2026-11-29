#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import json
import glob
import os

ROOT = "/Users/juboklee/life-project/life-help"

K7_K10_FINAL = {
    "am": {
        "korean-k7": {"name": "የንግግር አትክልት", "tagline": "ውስብስብ ሀሳቦችን ያገናኙ እና የሌሎችን ቃል ያስተላልፉ"},
        "korean-k8": {"name": "የትህትና ወንዝ", "tagline": "የትህትና አነጋገር እና የተገብሮ/አድራጊ ግሦች ስልቶች"},
        "korean-k9": {"name": "የቢሮ ማማ", "tagline": "ለኢሜይል፣ ስልክና ስብሰባዎች ተግባራዊ የንግድ ግንኙነት"},
        "korean-k10": {"name": "የባህል ደን", "tagline": "በዜናዎች፣ ፈሊጦችና ምሳሌዎች የኮሪያን ማህበረሰብ ይወቁ"}
    },
    "arz": {
        "korean-k7": {"name": "جنينة الكلام", "tagline": "اربط الأفكار المعقدة وانقل كلام الناس التانيين"},
        "korean-k8": {"name": "نهر الذوق والأدب", "tagline": "فروق الكلام بأدب وصيغ المبني للمجهول والسببية"},
        "korean-k9": {"name": "برج المكاتب", "tagline": "تواصل بيزنس عملي للإيميلات والتليفونات والاجتماعات"},
        "korean-k10": {"name": "غابة الثقافة", "tagline": "استكشف المجتمع الكوري من الأخبار والتعبيرات والأمثال"}
    },
    "gu": {
        "korean-k7": {"name": "વાણીનું ઉદ્યાન", "tagline": "જટિલ વિચારો જોડો અને અન્યની વાત રજૂ કરો"},
        "korean-k8": {"name": "શિષ્ટાચારની નદી", "tagline": "વિનમ્ર ભાષાની બારીકીઓ અને કર્મણિ/પ્રેરક પ્રયોગો"},
        "korean-k9": {"name": "ઑફિસ ટાવર", "tagline": "ઈમેલ, ફોન અને મીટિંગ્સ માટે વ્યાવહારિક વ્યવસાયિક સંચાર"},
        "korean-k10": {"name": "સંસ્કૃતિનું વન", "tagline": "સમાચારો, રૂઢિપ્રયોગો અને કહેવતો દ્વારા કોરિયન સમાજને સમજો"}
    },
    "kn": {
        "korean-k7": {"name": "ಮಾತಿನ ತೋಟ", "tagline": "ಸಂಕೀರ್ಣ ಆಲೋಚನೆಗಳನ್ನು ಜೋಡಿಸಿ ಇತರರ ಮಾತನ್ನು ತಿಳಿಸಿ"},
        "korean-k8": {"name": "ಸೌಜನ್ಯದ ನದಿ", "tagline": "ವಿನಮ್ರ ಭಾಷೆಯ ಸೂಕ್ಷ್ಮತೆಗಳು ಮತ್ತು ಕರ್ಮಣಿ/ಪ್ರೇರಣಾರ್ಥಕ ರೂಪಗಳು"},
        "korean-k9": {"name": "ಕಚೇರಿ ಗೋಪುರ", "tagline": "ಇಮೇಲ್, ಫೋನ್ ಮತ್ತು ಸಭೆಗಳಿಗಾಗಿ ಪ್ರಾಯೋಗಿಕ ವ್ಯವಹಾರ ಸಂವಹನ"},
        "korean-k10": {"name": "ಸಂಸ್ಕೃತಿಯ ಕಾಡು", "tagline": "ಸುದ್ದಿ, ನುಡಿಗಟ್ಟುಗಳು ಮತ್ತು ಗಾದೆಗಳ ಮೂಲಕ ಕೊರಿಯನ್ ಸಮಾಜ ತಿಳಿಯಿರಿ"}
    },
    "ml": {
        "korean-k7": {"name": "സംസാര ഉദ്യാനം", "tagline": "സങ്കീർണ്ണ ചിന്തകൾ ബന്ധിപ്പിച്ച് മറ്റുള്ളവരുടെ വാക്കുകൾ പങ്കിടുക"},
        "korean-k8": {"name": "മര്യാദയുടെ നദി", "tagline": "വിനയഭാഷയുടെ സൂക്ഷ്മതകളും കർമ്മണി/പ്രേരണാരൂപങ്ങളും"},
        "korean-k9": {"name": "ഓഫീസ് ടവർ", "tagline": "ഇമെയിൽ, ഫോൺ, മീറ്റിംഗുകൾക്കായുള്ള പ്രായോഗിക ബിസിനസ് ആശയവിനിമയം"},
        "korean-k10": {"name": "സംസ്കാര വനം", "tagline": "വാർത്തകൾ, ശൈലികൾ, പഴഞ്ചൊല്ലുകൾ വഴി കൊറിയൻ സമൂഹത്തെ അറിയുക"}
    },
    "mr": {
        "korean-k7": {"name": "संभाषणाची बाग", "tagline": "गुंतागुंतीचे विचार जोडा आणि इतरांचे बोलणे सांगा"},
        "korean-k8": {"name": "सौजन्याची नदी", "tagline": "आदरयुक्त भाषेचे बारकावे आणि कर्मणी/प्रयोजक रचना"},
        "korean-k9": {"name": "कार्यालय टॉवर", "tagline": "ईमेल, फोन आणि बैठकांसाठी व्यावहारिक व्यावसायिक संवाद"},
        "korean-k10": {"name": "संस्कृतीचे जंगल", "tagline": "बातम्या, वाक्प्रचार आणि म्हणींद्वारे कोरियन समाज समजून घ्या"}
    },
    "pa": {
        "korean-k7": {"name": "ਬੋਲਚਾਲ ਦਾ ਬਾਗ਼", "tagline": "ਗੁੰਝਲਦਾਰ ਵਿਚਾਰਾਂ ਨੂੰ ਜੋੜੋ ਅਤੇ ਦੂਜਿਆਂ ਦੇ ਸ਼ਬਦ ਸਾਂਝੇ ਕਰੋ"},
        "korean-k8": {"name": "ਨਿਮਰਤਾ ਦਾ ਦਰਿਆ", "tagline": "ਸਤਿਕਾਰਯੋਗ ਭਾਸ਼ਾ ਦੀਆਂ ਬਾਰੀਕੀਆਂ ਅਤੇ ਪ੍ਰੇਰਕ ਰੂਪ"},
        "korean-k9": {"name": "ਦਫ਼ਤਰੀ ਟਾਵਰ", "tagline": "ਈਮੇਲ, ਫ਼ੋਨ ਅਤੇ ਮੀਟਿੰਗਾਂ ਲਈ ਵਿਹਾਰਕ ਕਾਰੋਬਾਰੀ ਸੰਚਾਰ"},
        "korean-k10": {"name": "ਸੱਭਿਆਚਾਰ ਦਾ ਜੰਗਲ", "tagline": "ਖ਼ਬਰਾਂ, ਮੁਹਾਵਰਿਆਂ ਅਤੇ ਅਖੌਤਾਂ ਰਾਹੀਂ ਕੋਰੀਆਈ ਸਮਾਜ ਨੂੰ ਜਾਣੋ"}
    },
    "pcm": {
        "korean-k7": {"name": "Tori Garden", "tagline": "Connect deep thoughts and report wetin people tok"},
        "korean-k8": {"name": "River of Respect", "tagline": "Gentle polite way to tok, passive and causative style"},
        "korean-k9": {"name": "Office High Tower", "tagline": "Real business communication for email, call and meeting"},
        "korean-k10": {"name": "Forest of Culture", "tagline": "Learn Korea society through news, slang and proverbs"}
    },
    "si": {
        "korean-k7": {"name": "කථන උද්‍යානය", "tagline": "සංකීර්ණ සිතුවිලි සම්බන්ධ කර අන් අය පවසන දේ ප්‍රකාශ කරන්න"},
        "korean-k8": {"name": "විනීතත්වයේ ගංගාව", "tagline": "ගෞරවනීය භාෂාවේ සියුම් බව සහ කර්මකාරක ආකෘති"},
        "korean-k9": {"name": "කාර්යාල කුළුණ", "tagline": "ඊමේල්, දුරකථන සහ රැස්වීම් සඳහා ප්‍රායෝගික ව්‍යාපාරික සන්නිවේදනය"},
        "korean-k10": {"name": "සංස්කෘතික වනාන්තරය", "tagline": "පුවත්, ප්‍රස්ථා පිරුළු හරහා කොරියානු සමාජය ගවේෂණය කරන්න"}
    },
    "ta": {
        "korean-k7": {"name": "உரையாடல் தோட்டம்", "tagline": "சிக்கலான எண்ணங்களை இணைத்து மற்றவர்களின் சொற்களைக் கூறுங்கள்"},
        "korean-k8": {"name": "மரியாதையின் நதி", "tagline": "மரியாதையான உரையாடலின் நுணுக்கங்கள் மற்றும் பிறவினை வடிவங்கள்"},
        "korean-k9": {"name": "அலுவலக கோபுரம்", "tagline": "மின்னஞ்சல், தொலைபேசி மற்றும் கூட்டங்களுக்கான நடைமுறை வணிகத் தொடர்பு"},
        "korean-k10": {"name": "கலாச்சாரக் காடு", "tagline": "செய்திகள், மரபுத்தொடர்கள் மற்றும் பழமொழிகள் மூலம் கொரிய சமுதாயத்தை அறியுங்கள்"}
    },
    "te": {
        "korean-k7": {"name": "సంభాషణల ఉద్యానవనం", "tagline": "సంక్లిష్టమైన ఆలోచనలను కలిపి ఇతరుల మాటలను తెలియజేయండి"},
        "korean-k8": {"name": "మర్యాదల నది", "tagline": "గౌరవప్రదమైన భాషా నైపుణ్యాలు మరియు ప్రేరణార్థక రూపాలు"},
        "korean-k9": {"name": "కార్యాలయ భవనం", "tagline": "ఈమెయిల్, ఫోన్ మరియు సమావేశాల కోసం ఆచరణాత్మక వ్యాపార సంభాషణ"},
        "korean-k10": {"name": "సంస్కృతి వనం", "tagline": "వార్తలు, జాతీయాలు మరియు సామెతల ద్వారా కొరియన్ సమాజాన్ని అర్థం చేసుకోండి"}
    },
    "tet": {
        "korean-k7": {"name": "Jardín Lian Nian", "tagline": "Kona hanoin kompleksu sira no hato'o buat ne'ebé ema seluk hatete"},
        "korean-k8": {"name": "Mota Respeitu", "tagline": "Lian respeitu nian no forma pasiva no kauzativa"},
        "korean-k9": {"name": "Uma-Andar Eskritóriu", "tagline": "Komunikasaun negósiu prátiku ba email, telefone no reuniaun"},
        "korean-k10": {"name": "Ai-Laran Kultura", "tagline": "Esplora sosiedade koreana liuhusi notísia, espressaun no provérbiu"}
    }
}

overlays = sorted(glob.glob(f"{ROOT}/content/learn-overlays/*/korean.json"))
updated = 0

for p in overlays:
    loc = p.split("/")[-2]
    if loc not in K7_K10_FINAL:
        continue
    with open(p, "r", encoding="utf-8") as f:
        d = json.load(f)
    courses = d.get("courses", {})
    w_dict = K7_K10_FINAL[loc]
    loc_p = f"{ROOT}/lib/learn/i18n/locales/{loc}.json"
    titles = {}
    if os.path.exists(loc_p):
        with open(loc_p, "r", encoding="utf-8") as lf:
            ld = json.load(lf)
        titles = {
            "korean-k7": ld.get("grade.K7"),
            "korean-k8": ld.get("grade.K8"),
            "korean-k9": ld.get("grade.K9"),
            "korean-k10": ld.get("grade.K10")
        }
    for cid in ["korean-k7", "korean-k8", "korean-k9", "korean-k10"]:
        if cid in courses and cid in w_dict:
            courses[cid]["world"]["name"] = w_dict[cid]["name"]
            courses[cid]["world"]["tagline"] = w_dict[cid]["tagline"]
            if titles.get(cid):
                courses[cid]["title"] = titles[cid]
    with open(p, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, indent=2)
        f.write("\n")
    updated += 1

print(f"Patched final {updated} language overlays.")
