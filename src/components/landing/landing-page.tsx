"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Coffee,
} from "lucide-react";
import { LanguageSwitcher } from "@/components/common/language-switcher";
import { useTranslation } from "@/context/language-context";
import styles from "./landing-page.module.css";

interface RecipeData {
  id: string;
  tabLabelId: string;
  tabLabelEn: string;
  categoryTagId: string;
  categoryTagEn: string;
  titleId: string;
  titleEn: string;
  descId: string;
  descEn: string;
  image: string;
  ratio: string;
  tempId: string;
  tempEn: string;
  brewTime: string;
  grindSizeId: string;
  grindSizeEn: string;
  flavorsId: string[];
  flavorsEn: string[];
  baseIngredients: {
    nameId: string;
    nameEn: string;
    baseAmount: number;
    unit: string;
  }[];
}

const featuredRecipes: RecipeData[] = [
  {
    id: "v60",
    tabLabelId: "V60",
    tabLabelEn: "V60",
    categoryTagId: "Kopi",
    categoryTagEn: "Coffee",
    titleId: "Kopi V60",
    titleEn: "V60 coffee",
    descId: "Contoh resep V60 dengan takaran sederhana yang bisa kamu sesuaikan.",
    descEn: "A simple V60 recipe example you can adjust to taste.",
    image: "/assets/img/m187311853-1200.webp",
    ratio: "1:15",
    tempId: "92°C",
    tempEn: "92°C",
    brewTime: "3m 15s",
    grindSizeId: "Sedang",
    grindSizeEn: "Medium Grind",
    flavorsId: ["Tuang bertahap", "Air panas", "Atur sesuai selera"],
    flavorsEn: ["Pour in stages", "Hot water", "Adjust to taste"],
    baseIngredients: [
      { nameId: "Kopi bubuk", nameEn: "Ground coffee", baseAmount: 15, unit: "g" },
      { nameId: "Air", nameEn: "Water", baseAmount: 225, unit: "ml" },
    ],
  },
  {
    id: "cold-brew",
    tabLabelId: "Cold brew",
    tabLabelEn: "Cold brew",
    categoryTagId: "Kopi Spesial Dingin",
    categoryTagEn: "Chilled Specialty Coffee",
    titleId: "Cold brew gula aren",
    titleEn: "Palm sugar cold brew",
    descId: "Contoh cold brew dengan tambahan gula aren. Atur takaran sesuai seleramu.",
    descEn: "A cold brew example with palm sugar. Adjust the amounts to taste.",
    image: "/assets/img/m28989985-1200.webp",
    ratio: "1:12",
    tempId: "Dingin",
    tempEn: "Chilled",
    brewTime: "14 Jam",
    grindSizeId: "Kasar",
    grindSizeEn: "Coarse Grind",
    flavorsId: ["Simpan dingin", "Gilingan kasar", "Rendam 14 jam"],
    flavorsEn: ["Keep chilled", "Coarse grind", "Steep 14 hours"],
    baseIngredients: [
      { nameId: "Kopi bubuk", nameEn: "Ground coffee", baseAmount: 30, unit: "g" },
      { nameId: "Air dingin", nameEn: "Cold water", baseAmount: 360, unit: "ml" },
      { nameId: "Gula aren", nameEn: "Palm sugar", baseAmount: 15, unit: "ml" },
    ],
  },
  {
    id: "matcha",
    tabLabelId: "Matcha",
    tabLabelEn: "Matcha",
    categoryTagId: "Teh & Matcha Artisan",
    categoryTagEn: "Artisan Tea & Matcha",
    titleId: "Matcha susu oat",
    titleEn: "Matcha oat milk",
    descId: "Contoh matcha dingin dengan susu oat dan es.",
    descEn: "A simple iced matcha with oat milk and ice.",
    image: "/assets/img/m147143894-1200.webp",
    ratio: "1:10",
    tempId: "80°C Hangat",
    tempEn: "80°C Warm",
    brewTime: "4 Menit",
    grindSizeId: "Bubuk halus",
    grindSizeEn: "Fine powder",
    flavorsId: ["Kocok matcha", "Tuang ke susu oat", "Tambahkan es"],
    flavorsEn: ["Whisk the matcha", "Pour over oat milk", "Add ice"],
    baseIngredients: [
      { nameId: "Matcha", nameEn: "Matcha", baseAmount: 4, unit: "g" },
      { nameId: "Air hangat", nameEn: "Warm water", baseAmount: 40, unit: "ml" },
      { nameId: "Susu oat dingin", nameEn: "Chilled oat milk", baseAmount: 160, unit: "ml" },
      { nameId: "Es batu", nameEn: "Ice", baseAmount: 80, unit: "g" },
    ],
  },
];

const categories = [
  {
    id: "kopi",
    idLabel: "Kopi & Espresso",
    enLabel: "Coffee & Espresso",
    idDesc: "Kopi tubruk, espresso, V60, dan cold brew.",
    enDesc: "Espresso, V60, cold brew, and more.",
  },
  {
    id: "teh",
    idLabel: "Teh & Matcha",
    enLabel: "Tea & Matcha",
    idDesc: "Matcha, teh daun, dan seduhan herbal.",
    enDesc: "Matcha, loose-leaf tea, and herbal infusions.",
  },
  {
    id: "jus_smoothie",
    idLabel: "Jus & Smoothie",
    enLabel: "Juice & Smoothies",
    idDesc: "Jus buah, sayuran, dan smoothie.",
    enDesc: "Fruit juice, vegetable blends, and smoothies.",
  },
  {
    id: "mocktail",
    idLabel: "Mocktail & Soda",
    enLabel: "Mocktails & Soda",
    idDesc: "Minuman soda, spritz, dan racikan tanpa alkohol.",
    enDesc: "Spritzes, citrus drinks, and homemade soda.",
  },
  {
    id: "cokelat",
    idLabel: "Cokelat & Kakao",
    enLabel: "Chocolate & Cocoa",
    idDesc: "Cokelat panas, kakao, dan mocha.",
    enDesc: "Hot chocolate, cocoa, and mocha.",
  },
  {
    id: "susu_yogurt",
    idLabel: "Susu & Fermentasi",
    enLabel: "Milk & Yogurt",
    idDesc: "Oat milk latte, kefir probiotik, dan minuman kultur aktif.",
    enDesc: "Milk drinks, yogurt blends, and kefir.",
  },
  {
    id: "tradisional",
    idLabel: "Minuman Tradisional",
    enLabel: "Heritage Drinks",
    idDesc: "Wedang jahe rempah, jamu kunyit asam, bajigur, bir pletok.",
    enDesc: "Jamu, ginger drinks, bajigur, and bir pletok.",
  },
  {
    id: "lainnya",
    idLabel: "Lainnya",
    enLabel: "Other drinks",
    idDesc: "Kombucha rumahan, infused water, dan sirup buatan sendiri.",
    enDesc: "Kombucha, infused water, and homemade syrups.",
  },
];

const copy = {
  id: {
    skip: "Lewati ke konten utama",
    systemBadge: "TEMPAT BERBAGI RESEP MINUMAN",
    navSimulator: "Beranda",
    navLedger: "Cerita Racik",
    navTaxonomy: "Kategori",
    navProtocol: "Cara Kerja",
    signIn: "Masuk",
    signUp: "Gabung Racik",
    heroHeadline: "Setiap racikan punya cerita.",
    heroLead:
      "Kopi pagi, teh sore, atau minuman buatan rumah—sering ada cerita kecil di baliknya. Racik mengumpulkan resep agar bisa disimpan, dicoba, dan dibagikan.",
    exploreBtn: "Jelajahi Resep",
    logRecipeBtn: "Tulis Resep",
    simTitle: "CONTOH RACIKAN",
    specRatio: "Rasio kopi dan air",
    specTemp: "Suhu air",
    specTime: "Waktu seduh",
    specGrind: "Ukuran gilingan",
    ingredientsHeader: "Bahan",
    unitCol: "Jumlah",
    flavorsHeader: "Langkah utama",
    ledgerKicker: "KISAH DI BALIK RACIKAN",
    ledgerHeading: "Segelas minuman, banyak cara membuatnya.",
    ledgerSubtext:
      "Resep membantu kita mengingat takaran dan langkah. Selebihnya, selalu ada ruang untuk menyesuaikannya dengan selera.",
    case1Title: "Kopi V60",
    case1Method: "Contoh seduhan",
    case1Desc:
      "Mulai dengan kopi dan air, lalu atur suhu serta cara menuang. Ubah takarannya sampai rasanya pas untukmu.",
    case1Param1Label: "Rasio contoh",
    case1Param1Val: "1:15",
    case1Param1Desc: "15g kopi : 225ml air",
    case1Param2Label: "Suhu air",
    case1Param2Val: "92°C",
    case1Param2Desc: "Bisa disesuaikan",
    case1Param3Label: "Waktu seduh",
    case1Param3Val: "3m 15s",
    case1Param3Desc: "Ikuti selera dan biji kopi",
    case2Title: "Cold brew",
    case2Method: "Contoh seduhan",
    case2Desc:
      "Campur kopi dan air, kemudian simpan dalam keadaan dingin. Catat lama rendam dan takarannya agar mudah dicoba lagi.",
    case2Param1Label: "Rasio contoh",
    case2Param1Val: "1:12",
    case2Param1Desc: "30g kopi : 360ml air",
    case2Param2Label: "Suhu simpan",
    case2Param2Val: "4°C",
    case2Param2Desc: "Di dalam kulkas",
    case2Param3Label: "Waktu rendam",
    case2Param3Val: "14 jam",
    case2Param3Desc: "Sesuaikan dengan selera",
    taxKicker: "JELAJAHI BERBAGAI MINUMAN",
    taxHeading: "Apa yang ingin kamu racik?",
    taxSubtext:
      "Cari resep lewat jenis minuman yang kamu suka, dari kopi pagi sampai minuman tradisional.",
    protoKicker: "MULAI DI RACIK",
    protoHeading: "Temukan resep. Coba. Bagikan.",
    protoSubtext:
      "Simpan resep yang ingin dicoba, lalu catat dan bagikan racikanmu sendiri.",
    step1Title: "Cari minuman",
    step1Desc: "Jelajahi kategori dan temukan resep yang ingin kamu coba.",
    step1Action: "Jelajahi resep",
    step2Title: "Tulis racikanmu",
    step2Desc: "Tambahkan bahan, takaran, dan langkah yang biasa kamu pakai.",
    step2Action: "Tulis resep",
    step3Title: "Simpan dan bagikan",
    step3Desc:
      "Buat akun untuk menyimpan resep favorit dan membagikan racikanmu.",
    step3Action: "Buat akun",
    closingTitle: "Resep andalanmu layak dibagikan.",
    closingSubtext:
      "Mulai kumpulkan resep yang kamu suka dan bagikan racikan buatanmu di Racik.",
    closingButtonText: "Gabung Racik",
    footerWordmark: "RACIK",
    footerTagline: "Tempat menyimpan dan berbagi resep minuman.",
    footerBrowse: "Jelajahi Resep",
    footerSearch: "Cari Minuman",
    footerSignIn: "Masuk Akun",
    footerSignUp: "Buat Akun",
  },
  en: {
    skip: "Skip to main content",
    systemBadge: "A PLACE TO SHARE DRINK RECIPES",
    navSimulator: "Home",
    navLedger: "Our story",
    navTaxonomy: "Categories",
    navProtocol: "How it works",
    signIn: "Sign In",
    signUp: "Join Racik",
    heroHeadline: "Every drink has a story.",
    heroLead:
      "A morning coffee, afternoon tea, or a drink made at home—there is often a small story behind it. Racik brings recipes together so they can be saved, tried, and shared.",
    exploreBtn: "Explore Recipes",
    logRecipeBtn: "Write a Recipe",
    simTitle: "RECIPE EXAMPLE",
    specRatio: "Coffee to water",
    specTemp: "Water temperature",
    specTime: "Brew time",
    specGrind: "Grind size",
    ingredientsHeader: "Ingredients",
    unitCol: "Amount",
    flavorsHeader: "Key steps",
    ledgerKicker: "A RECIPE HAS A STORY",
    ledgerHeading: "One drink, many ways to make it.",
    ledgerSubtext:
      "A recipe helps you remember the ingredients and steps. There is always room to make it your own.",
    case1Title: "V60 coffee",
    case1Method: "Brew example",
    case1Desc:
      "Start with coffee and water, then adjust the temperature and pour. Change the amounts until it tastes right to you.",
    case1Param1Label: "Example ratio",
    case1Param1Val: "1:15",
    case1Param1Desc: "15g coffee : 225ml water",
    case1Param2Label: "Water temperature",
    case1Param2Val: "92°C",
    case1Param2Desc: "Adjust to taste",
    case1Param3Label: "Brew time",
    case1Param3Val: "3m 15s",
    case1Param3Desc: "Depends on your coffee and taste",
    case2Title: "Cold brew",
    case2Method: "Brew example",
    case2Desc:
      "Mix coffee and water, then leave it to steep in the fridge. Note the time and amounts so you can make it again.",
    case2Param1Label: "Example ratio",
    case2Param1Val: "1:12",
    case2Param1Desc: "30g coffee : 360ml water",
    case2Param2Label: "Storage temperature",
    case2Param2Val: "4°C",
    case2Param2Desc: "In the fridge",
    case2Param3Label: "Steep time",
    case2Param3Val: "14 hours",
    case2Param3Desc: "Adjust to taste",
    taxKicker: "FIND SOMETHING TO MAKE",
    taxHeading: "What are you in the mood for?",
    taxSubtext:
      "Browse by the drinks you enjoy, from morning coffee to familiar Indonesian favorites.",
    protoKicker: "GET STARTED",
    protoHeading: "Find a recipe. Make it. Share it.",
    protoSubtext:
      "Save recipes you want to try, then write down and share your own.",
    step1Title: "Find a drink",
    step1Desc: "Browse the categories and find something you would like to make.",
    step1Action: "Explore recipes",
    step2Title: "Write your recipe",
    step2Desc: "Add the ingredients, amounts, and steps you use.",
    step2Action: "Write a recipe",
    step3Title: "Save and share",
    step3Desc: "Create an account to save recipes and share your own.",
    step3Action: "Create an account",
    closingTitle: "A recipe you love is worth sharing.",
    closingSubtext:
      "Keep the recipes you like in one place, and share what you make on Racik.",
    closingButtonText: "Join Racik",
    footerWordmark: "RACIK",
    footerTagline: "A place to save and share drink recipes.",
    footerBrowse: "Explore recipes",
    footerSearch: "Find a drink",
    footerSignIn: "Sign In",
    footerSignUp: "Create an account",
  },
};

export function LandingPage() {
  const { locale } = useTranslation();
  const text = copy[locale] || copy.en;
  const langCode = locale === "id" ? "id" : "en";

  const [activeRecipeIndex, setActiveRecipeIndex] = useState(0);

  const currentRecipe = featuredRecipes[activeRecipeIndex];

  return (
    <div className={`${styles.page} wrap`} lang={langCode}>
      <a className={styles.skipLink} href="#landing-content">
        {text.skip}
      </a>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <div className={styles.brandGroup}>
            <Link className={styles.wordmark} href="/" aria-label="Racik home">
              <span>{text.footerWordmark}</span>
            </Link>
          </div>

          <nav className={styles.nav} aria-label="Landing page navigation">
            <a className={styles.navLink} href="#simulator">
              {text.navSimulator}
            </a>
            <a className={styles.navLink} href="#ledger">
              {text.navLedger}
            </a>
            <a className={styles.navLink} href="#taksonomi">
              {text.navTaxonomy}
            </a>
            <a className={styles.navLink} href="#protokol">
              {text.navProtocol}
            </a>
          </nav>

          <div className={styles.headerActions}>
            <div className={styles.languageSwitcher}>
              <LanguageSwitcher />
            </div>
            <a className={styles.signInLink} href="/auth/login">
              {text.signIn}
            </a>
            <a className={styles.signUpButton} href="/auth/register">
              <span>{text.signUp}</span>
              <ArrowRight size={14} aria-hidden="true" />
            </a>
          </div>
        </div>
      </header>
      <main id="landing-content">
        <section id="simulator" className={styles.hero} aria-labelledby="hero-title">
          <div className={`${styles.heroInner} wrap`}>
            <div className={styles.heroContent}>
              <div className={styles.metaDatumPill}>
                <Coffee size={14} aria-hidden="true" />
                <span>{text.systemBadge}</span>
              </div>

              <h1 id="hero-title" className={styles.heroTitle}>
                {text.heroHeadline}
              </h1>

              <p className={styles.heroLead}>{text.heroLead}</p>

              <div className={styles.heroActions}>
                <Link className={styles.primaryAction} href="/explore">
                  <span>{text.exploreBtn}</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
                <Link className={styles.secondaryAction} href="/create">
                  <span>{text.logRecipeBtn}</span>
                </Link>
              </div>
            </div>
            <div
              className={`${styles.simulatorPanel} app-frame`}
              aria-label={locale === "id" ? currentRecipe.titleId : currentRecipe.titleEn}
            >
              <div className={styles.panelHeaderBar}>
                <div className={styles.panelTitleGroup}>
                  <span className={styles.panelTitle}>{text.simTitle}</span>
                </div>
              </div>
              <div className={styles.recipeTabNav} role="tablist" aria-label="Preset resep minuman">
                {featuredRecipes.map((recipe, index) => {
                  const isActive = index === activeRecipeIndex;
                  return (
                    <button
                      key={recipe.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActiveRecipeIndex(index)}
                      className={`${styles.recipeTabBtn} ${isActive ? styles.recipeTabBtnActive : ""}`}
                    >
                      {locale === "id" ? recipe.tabLabelId : recipe.tabLabelEn}
                    </button>
                  );
                })}
              </div>
              <div className={styles.simulatorBody}>
                <div className={styles.brewHeadlineRow}>
                  <div>
                    <h3 className={styles.recipeName}>
                      {locale === "id" ? currentRecipe.titleId : currentRecipe.titleEn}
                    </h3>
                    <p className={styles.recipeDesc}>
                      {locale === "id" ? currentRecipe.descId : currentRecipe.descEn}
                    </p>
                  </div>
                </div>
                <div className={styles.visualPreviewBox}>
                    <Image
                    src={currentRecipe.image}
                    alt={locale === "id" ? currentRecipe.titleId : currentRecipe.titleEn}
                    className={styles.visualImg}
                    width={560}
                    height={200}
                    fetchPriority="high"
                    loading="eager"
                    style={{ height: "auto" }}
                  />
                  <span className={styles.categoryOverlayTag}>
                    {locale === "id" ? currentRecipe.categoryTagId : currentRecipe.categoryTagEn}
                  </span>
                </div>
                <div className={styles.telemetryGrid}>
                  <div className={styles.telemetryBlock}>
                    <span className={styles.telemetryLabel}>{text.specRatio}</span>
                    <span className={styles.telemetryValue}>{currentRecipe.ratio}</span>
                  </div>
                  <div className={styles.telemetryBlock}>
                    <span className={styles.telemetryLabel}>{text.specTemp}</span>
                    <span className={styles.telemetryValue}>
                      {locale === "id" ? currentRecipe.tempId : currentRecipe.tempEn}
                    </span>
                  </div>
                  <div className={styles.telemetryBlock}>
                    <span className={styles.telemetryLabel}>{text.specTime}</span>
                    <span className={styles.telemetryValue}>{currentRecipe.brewTime}</span>
                  </div>
                  <div className={styles.telemetryBlock}>
                    <span className={styles.telemetryLabel}>{text.specGrind}</span>
                    <span className={styles.telemetryValue}>
                      {locale === "id" ? currentRecipe.grindSizeId : currentRecipe.grindSizeEn}
                    </span>
                  </div>
                </div>
                <div className={styles.ingredientsMatrix}>
                  <div className={styles.ingredientsMatrixHeader}>
                    <span>{text.ingredientsHeader}</span>
                    <span>{text.unitCol}</span>
                  </div>
                  <div className={styles.ingredientsRowList}>
                    {currentRecipe.baseIngredients.map((item, idx) => {
                      const name = locale === "id" ? item.nameId : item.nameEn;
                      return (
                        <div key={idx} className={styles.ingredientItem}>
                          <span className={styles.ingredientName}>{name}</span>
                          <span className={styles.ingredientQuantity}>
                            {item.baseAmount} {item.unit}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className={styles.flavorLedger}>
                  <span className={styles.flavorLedgerLabel}>{text.flavorsHeader}</span>
                  <p className={styles.flavorNotes}>
                    {(locale === "id" ? currentRecipe.flavorsId : currentRecipe.flavorsEn).join(" · ")}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
        <section id="ledger" className={styles.section} aria-labelledby="ledger-title">
            <div className={`${styles.container} wrap`}>
            <div className={styles.sectionHeader}>
              <span className={styles.sectionKicker}>{text.ledgerKicker}</span>
              <h2 id="ledger-title" className={styles.sectionHeading}>
                {text.ledgerHeading}
              </h2>
              <p className={styles.sectionSubtext}>{text.ledgerSubtext}</p>
            </div>

            <div className={styles.ledgerGrid}>
              <article className={styles.ledgerCard}>
                <div className={styles.cardHeaderRow}>
                  <h3 className={styles.cardDrinkTitle}>{text.case1Title}</h3>
                  <span className={styles.cardMethodCode}>{text.case1Method}</span>
                </div>

                <div className={styles.extractionParameters}>
                  <div className={styles.paramItem}>
                    <span className={styles.paramLabel}>{text.case1Param1Label}</span>
                    <span className={styles.paramValue}>{text.case1Param1Val}</span>
                  </div>
                  <div className={styles.paramItem}>
                    <span className={styles.paramLabel}>{text.case1Param2Label}</span>
                    <span className={styles.paramValue}>{text.case1Param2Val}</span>
                  </div>
                  <div className={styles.paramItem}>
                    <span className={styles.paramLabel}>{text.case1Param3Label}</span>
                    <span className={styles.paramValue}>{text.case1Param3Val}</span>
                  </div>
                </div>

                <p className={styles.cardNarrative}>{text.case1Desc}</p>

              </article>

              <article className={styles.ledgerCard}>
                <div className={styles.cardHeaderRow}>
                  <h3 className={styles.cardDrinkTitle}>{text.case2Title}</h3>
                  <span className={styles.cardMethodCode}>{text.case2Method}</span>
                </div>

                <div className={styles.extractionParameters}>
                  <div className={styles.paramItem}>
                    <span className={styles.paramLabel}>{text.case2Param1Label}</span>
                    <span className={styles.paramValue}>{text.case2Param1Val}</span>
                  </div>
                  <div className={styles.paramItem}>
                    <span className={styles.paramLabel}>{text.case2Param2Label}</span>
                    <span className={styles.paramValue}>{text.case2Param2Val}</span>
                  </div>
                  <div className={styles.paramItem}>
                    <span className={styles.paramLabel}>{text.case2Param3Label}</span>
                    <span className={styles.paramValue}>{text.case2Param3Val}</span>
                  </div>
                </div>

                <p className={styles.cardNarrative}>{text.case2Desc}</p>

              </article>
            </div>
          </div>
        </section>
        <section id="taksonomi" className={styles.section} aria-labelledby="tax-title">
            <div className={`${styles.container} wrap`}>
            <div className={styles.sectionHeader}>
              <span className={styles.sectionKicker}>{text.taxKicker}</span>
              <h2 id="tax-title" className={styles.sectionHeading}>
                {text.taxHeading}
              </h2>
              <p className={styles.sectionSubtext}>{text.taxSubtext}</p>
            </div>

            <div className={styles.taxonomyMatrix}>
              {categories.map((cat) => {
                const label = locale === "id" ? cat.idLabel : cat.enLabel;
                const desc = locale === "id" ? cat.idDesc : cat.enDesc;
                return (
                  <Link
                    key={cat.id}
                    href={`/explore?category=${cat.id}`}
                    className={styles.taxonomyCell}
                  >
                    <span className={styles.cellName}>{label}</span>
                    <span className={styles.cellDesc}>{desc}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
        <section id="protokol" className={styles.section} aria-labelledby="proto-title">
            <div className={`${styles.container} wrap`}>
            <div className={styles.sectionHeader}>
              <span className={styles.sectionKicker}>{text.protoKicker}</span>
              <h2 id="proto-title" className={styles.sectionHeading}>
                {text.protoHeading}
              </h2>
              <p className={styles.sectionSubtext}>{text.protoSubtext}</p>
            </div>

            <ol className={styles.protocolGrid}>
              <li className={styles.protocolBlock}>
                <h3 className={styles.protocolTitle}>{text.step1Title}</h3>
                <p className={styles.protocolDesc}>{text.step1Desc}</p>
                <Link className={styles.protocolActionLink} href="/create">
                  <span>{text.step1Action}</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </li>

              <li className={styles.protocolBlock}>
                <h3 className={styles.protocolTitle}>{text.step2Title}</h3>
                <p className={styles.protocolDesc}>{text.step2Desc}</p>
                <Link className={styles.protocolActionLink} href="/explore">
                  <span>{text.step2Action}</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </li>

              <li className={styles.protocolBlock}>
                <h3 className={styles.protocolTitle}>{text.step3Title}</h3>
                <p className={styles.protocolDesc}>{text.step3Desc}</p>
                <a className={styles.protocolActionLink} href="/auth/register">
                  <span>{text.step3Action}</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </a>
              </li>
            </ol>
          </div>
        </section>
        <section className={styles.section}>
          <div className={`${styles.container} wrap`}>
            <div className={styles.closingCard}>
              <h2 className={styles.closingTitle}>{text.closingTitle}</h2>
              <p className={styles.closingDesc}>{text.closingSubtext}</p>
              <a className={styles.primaryAction} href="/auth/register">
                <span>{text.closingButtonText}</span>
                <ArrowRight size={15} aria-hidden="true" />
              </a>
            </div>
          </div>

          <footer className={styles.footer}>
            <div className={styles.footerInner}>
              <div className={styles.footerBrandCol}>
                <Link className={styles.footerWordmark} href="/">
                  {text.footerWordmark}
                </Link>
                <span className={styles.footerTagline}>{text.footerTagline}</span>
              </div>

              <nav className={styles.footerNav} aria-label="Footer navigation">
                <Link className={styles.footerLink} href="/explore">
                  {text.footerBrowse}
                </Link>
                <Link className={styles.footerLink} href="/search">
                  {text.footerSearch}
                </Link>
                <a className={styles.footerLink} href="/auth/login">
                  {text.footerSignIn}
                </a>
                <a className={styles.footerLink} href="/auth/register">
                  {text.footerSignUp}
                </a>
                <div className={styles.languageSwitcher}>
                  <LanguageSwitcher />
                </div>
              </nav>
            </div>
          </footer>
        </section>
      </main>
    </div>
  );
}
