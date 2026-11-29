#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import json
import glob
import os

ROOT = "/Users/juboklee/life-project/life-help"

K7_K10_EXTRA = {
    "bn": {
        "korean-k7": {"name": "কথার বাগান", "tagline": "জটিল ভাবনা যুক্ত করুন এবং অন্যের কথা প্রকাশ করুন"},
        "korean-k8": {"name": "ভদ্রতার নদী", "tagline": "শ্রদ্ধাপূর্ণ কথার সূক্ষ্মতা, কর্মবাচ্য ও প্রযোজক রূপ"},
        "korean-k9": {"name": "অফিস টাওয়ার", "tagline": "ইমেল, ফোন ও বৈঠকের জন্য বাস্তব ব্যবসায়িক যোগাযোগ"},
        "korean-k10": {"name": "সংস্কৃতির বন", "tagline": "সংবাদ, প্রবাদ ও বাগধারার মাধ্যমে কোরিয়ান সমাজ জানুন"}
    },
    "it": {
        "korean-k7": {"name": "Giardino dell'Eloquio", "tagline": "Collega pensieri complessi e riferisci le parole altrui"},
        "korean-k8": {"name": "Fiume della Cortesia", "tagline": "Sfumature del discorso formale, forma passiva e causativa"},
        "korean-k9": {"name": "Torre degli Uffici", "tagline": "Comunicazione aziendale pratica per e-mail, telefono e riunioni"},
        "korean-k10": {"name": "Foresta della Cultura", "tagline": "Esplora la società coreana attraverso notizie, idiomi e proverbi"}
    },
    "kk": {
        "korean-k7": {"name": "Сөйлеу бағы", "tagline": "Күрделі ойларды байланыстырып, өзгенің сөзін жеткізіңіз"},
        "korean-k8": {"name": "Әдептілік өзені", "tagline": "Сыпайы сөйлеудің нәзіктіктері, ырықсыз және өзгелік етіс"},
        "korean-k9": {"name": "Кеңсе мұнарасы", "tagline": "Хат-хабар, телефон және жиналыстарға арналған іскери қарым-қатынас"},
        "korean-k10": {"name": "Мәдениет орманы", "tagline": "Жаңалықтар, идиомалар мен мақалдар арқылы Корея қоғамын таныңыз"}
    },
    "nl": {
        "korean-k7": {"name": "Tuin van het Gesprek", "tagline": "Verbind complexe gedachten en breng woorden van anderen over"},
        "korean-k8": {"name": "Rivier van Beleefdheid", "tagline": "Nuances van beleefde taal, passieve en causatieve vormen"},
        "korean-k9": {"name": "Kantoortoren", "tagline": "Praktische zakelijke communicatie voor e-mails, telefoon en vergaderingen"},
        "korean-k10": {"name": "Woud van Cultuur", "tagline": "Verken de Koreaanse samenleving via nieuws, idiomen en spreekwoorden"}
    },
    "no": {
        "korean-k7": {"name": "Talens hage", "tagline": "Knytt sammen komplekse tanker og gengi andres ord"},
        "korean-k8": {"name": "Høflighetens elv", "tagline": "Nyanser i høflig tale, passiv og kausativ form"},
        "korean-k9": {"name": "Kontortårnet", "tagline": "Praktisk forretningskommunikasjon for e-post, telefon og møter"},
        "korean-k10": {"name": "Kulturens skog", "tagline": "Utforsk det koreanske samfunnet gjennom nyheter, idiomer og ordtak"}
    },
    "da": {
        "korean-k7": {"name": "Talens have", "tagline": "Forbind komplekse tanker og gengiv andres ord"},
        "korean-k8": {"name": "Høflighedens flod", "tagline": "Nuancer i høflig tale, passiv og kausativ form"},
        "korean-k9": {"name": "Kontortårnet", "tagline": "Praktisk forretningskommunikation til e-mails, telefon og møder"},
        "korean-k10": {"name": "Kulturens skov", "tagline": "Udforsk det koreanske samfund gennem nyheder, idiomer og ordsprog"}
    },
    "sv": {
        "korean-k7": {"name": "Talets trädgård", "tagline": "Knyt samman komplexa tankar och återge vad andra säger"},
        "korean-k8": {"name": "Artighetens flod", "tagline": "Nyanser i artigt tal samt passiva och kausativa former"},
        "korean-k9": {"name": "Kontorstornet", "tagline": "Praktisk affärskommunikation för e-post, telefon och möten"},
        "korean-k10": {"name": "Kulturens skog", "tagline": "Utforska det koreanska samhället genom nyheter, idiom och ordspråk"}
    },
    "pl": {
        "korean-k7": {"name": "Ogród Mowy", "tagline": "Łącz złożone myśli i przekazuj słowa innych osób"},
        "korean-k8": {"name": "Rzeka Uprzejmości", "tagline": "Niuanse języka grzecznościowego, strona bierna i kauzatywna"},
        "korean-k9": {"name": "Wieża Biurowa", "tagline": "Praktyczna komunikacja biznesowa w e-mailach, rozmowach i spotkaniach"},
        "korean-k10": {"name": "Las Kultury", "tagline": "Odkrywaj koreańskie społeczeństwo poprzez wiadomości, idiomy i przysłowia"}
    },
    "pt": {
        "korean-k7": {"name": "Jardim do Discurso", "tagline": "Conecte pensamentos complexos e transmita as palavras de outros"},
        "korean-k8": {"name": "Rio da Cortesia", "tagline": "Nuances da linguagem polida, voz passiva e causativa"},
        "korean-k9": {"name": "Torre de Escritórios", "tagline": "Comunicação empresarial prática para e-mails, chamadas e reuniões"},
        "korean-k10": {"name": "Floresta da Cultura", "tagline": "Explore a sociedade coreana através de notícias, expressões e provérbios"}
    },
    "tr": {
        "korean-k7": {"name": "Söz Bahçesi", "tagline": "Karmaşık düşünceleri bağlayın ve başkalarının sözlerini aktarın"},
        "korean-k8": {"name": "Nezaket Nehri", "tagline": "Kibar konuşmanın incelikleri, edilgen ve ettirgen yapılar"},
        "korean-k9": {"name": "Ofis Kulesi", "tagline": "E-posta, telefon ve toplantılar için pratik iş iletişimi"},
        "korean-k10": {"name": "Kültür Ormanı", "tagline": "Haberler, deyimler ve atasözleri aracılığıyla Kore toplumunu keşfedin"}
    },
    "uk": {
        "korean-k7": {"name": "Сад мовлення", "tagline": "Поєднуйте складні думки та переказуйте слова інших людей"},
        "korean-k8": {"name": "Ріка ввічливості", "tagline": "Нюанси ввічливого мовлення, пасивний і каузативний стани"},
        "korean-k9": {"name": "Офісна вежа", "tagline": "Практичне ділове спілкування для пошти, дзвінків і зустрічей"},
        "korean-k10": {"name": "Ліс культури", "tagline": "Досліджуйте корейське суспільство через новини, ідіоми та прислів'я"}
    },
    "el": {
        "korean-k7": {"name": "Κήπος του Λόγου", "tagline": "Συνδέστε σύνθετες σκέψεις και μεταφέρετε τα λόγια των άλλων"},
        "korean-k8": {"name": "Ποταμός της Ευγένειας", "tagline": "Αποχρώσεις ευγενούς λόγου, παθητική και ποιητική φωνή"},
        "korean-k9": {"name": "Πύργος Γραφείων", "tagline": "Πρακτική επαγγελματική επικοινωνία για email, τηλέφωνο και συναντήσεις"},
        "korean-k10": {"name": "Δάσος του Πολιτισμού", "tagline": "Εξερευνήστε την κορεατική κοινωνία μέσα από ειδήσεις και παροιμίες"}
    },
    "he": {
        "korean-k7": {"name": "גן הדיבור", "tagline": "חברו מחשבות מורכבות ומסרו דברים שאחרים אמרו"},
        "korean-k8": {"name": "נהר הנימוס", "tagline": "דקויות הדיבור המנומס, צורות סביל וגרימה"},
        "korean-k9": {"name": "מגדל המשרדים", "tagline": "תקשורת עסקית מעשית לאימייל, טלפון ופגישות"},
        "korean-k10": {"name": "יער התרבות", "tagline": "גלו את החברה הקוריאנית דרך חדשות, ניבים ופתגמים"}
    },
    "fa": {
        "korean-k7": {"name": "باغ گفتار", "tagline": "افکار پیچیده را به هم پیوند دهید و سخنان دیگران را بازگو کنید"},
        "korean-k8": {"name": "رود ادب و احترام", "tagline": "ظرافت‌های کلام مؤدبانه و افعال مجهول و سببی"},
        "korean-k9": {"name": "برج اداری", "tagline": "ارتباطات تجاری کاربردی برای ایمیل، تلفن و جلسات"},
        "korean-k10": {"name": "جنگل فرهنگ", "tagline": "جامعه کره را از طریق اخبار، اصطلاحات و ضرب‌المثل‌ها کشف کنید"}
    },
    "ur": {
        "korean-k7": {"name": "گفتگو کا باغ", "tagline": "پیچیدہ خیالات کو جوڑیں اور دوسروں کی باتیں بیان کریں"},
        "korean-k8": {"name": "شائستگی کا دریا", "tagline": "شائستہ گفتگو کی باریکیاں اور مجہول و متعدی اشکال"},
        "korean-k9": {"name": "دفتر کا مینار", "tagline": "ای میل، فون اور میٹنگز کے لیے عملی کاروباری رابطہ"},
        "korean-k10": {"name": "ثقافت کا جنگل", "tagline": "خبروں، محاوروں اور ضرب الامثال کے ذریعے کورین معاشرے کو جانیں"}
    },
    "sw": {
        "korean-k7": {"name": "Bustani ya Mazungumzo", "tagline": "Unganisha mawazo changamano na ueleze kile wengine wanasema"},
        "korean-k8": {"name": "Mto wa Adabu", "tagline": "Ufahamu wa lugha ya heshima na muundo wa kurejelewa"},
        "korean-k9": {"name": "Jengo la Ofisi", "tagline": "Mawasiliano ya vitendo ya kibiashara kwa barua pepe, simu na mikutano"},
        "korean-k10": {"name": "Msitu wa Utamaduni", "tagline": "Chunguza jamii ya Korea kupitia habari, semi na methali"}
    }
}

overlays = sorted(glob.glob(f"{ROOT}/content/learn-overlays/*/korean.json"))
updated = 0

for p in overlays:
    loc = p.split("/")[-2]
    with open(p, "r", encoding="utf-8") as f:
        d = json.load(f)
    courses = d.get("courses", {})
    
    # Read titles from lib/learn/i18n/locales/<loc>.json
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

    changed = False
    if courses.get("korean-k7", {}).get("world", {}).get("name") == "Speech Garden":
        w_dict = K7_K10_EXTRA.get(loc)
        for cid in ["korean-k7", "korean-k8", "korean-k9", "korean-k10"]:
            if cid in courses:
                if w_dict and cid in w_dict:
                    courses[cid]["world"]["name"] = w_dict[cid]["name"]
                    courses[cid]["world"]["tagline"] = w_dict[cid]["tagline"]
                if titles.get(cid):
                    courses[cid]["title"] = titles[cid]
                changed = True
    
    if changed:
        with open(p, "w", encoding="utf-8") as f:
            json.dump(d, f, ensure_ascii=False, indent=2)
            f.write("\n")
        updated += 1

print(f"Patched {updated} more language overlays.")
