// Shape of the static UI-string catalog. en.json and ne.json must both satisfy
// this type, and the i18n-parity check (scripts/i18n-parity.ts) enforces that
// their keys stay in lockstep.

import type { FaqTopic } from "@/lib/validation/schemas";

export interface Messages {
  common: {
    all: string;
    inStock: string;
    /** "In stock ({n})" — {n} is replaced with the count. */
    inStockCount: string;
    loading: string;
    networkError: string;
    new: string;
    object: string;
    objects: string;
    /** "Only {n} left" — low-stock warning; {n} is replaced with the count. */
    onlyNLeft: string;
    outOfStock: string;
    /** Hero scroll-down indicator, e.g. "Scroll ↓". */
    scrollDown: string;
    showroomOnly: string;
    sku: string;
    view: string;
    viewAll: string;
    retry: string;
    decreaseLabel: string;
    increaseLabel: string;
    clearSearch: string;
  };
  product: {
    enquireOnWhatsapp: string;
    listen: string;
    priceOnEnquiry: string;
    /** Prefix before the computed member price on offer cards. */
    members: string;
    /** "approx. USD {n}" — the dollar figure beside the NPR price. */
    approxUsd: string;
    /** Rate note: {date} the rate is for, {rate} NPR per USD. */
    fxNote: string;
    reserve: string;
    reserveShowroom: string;
    reserveShowroomAny: string;
    reserveNotePriced: string;
    reserveNoteEnquiry: string;
    viewingLink: string;
    viewingBody: string;
    viewingCta: string;
    deliveryLink: string;
    deliveryBody: string;
    deliveryCta: string;
    msgReserve: string;
    msgViewing: string;
    msgDelivery: string;
    msgPrice: string;
    msgPriceOnEnquiry: string;
    msgSku: string;
    msgShowroom: string;
    showroomOnlyNote: string;
    addToCart: string;
    aboutTab: string;
    howToUseTab: string;
    elementStoryTab: string;
    frequentlyBoughtWith: string;
    oftenTogether: string;
    dimensionsHeading: string;
    dimLength: string;
    dimWidth: string;
    dimHeight: string;
    dimDiameter: string;
    dimWeight: string;
    detailsHeading: string;
    detailMaterial: string;
    detailElement: string;
    detailCare: string;
    detailFinish: string;
    finishOiled: string;
    finishPolished: string;
    finishBrushed: string;
    finishPainted: string;
    finishPlated: string;
    finishNatural: string;
    photosLabel: string;
    viewLarger: string;
    viewerClose: string;
    viewerPrev: string;
    viewerNext: string;
    viewerCount: string;
    optionN: string;
    wishlistAdd: string;
    wishlistRemove: string;
  };
  forms: {
    tooShort: string;
    required: string;
    emailInvalid: string;
    phoneInvalid: string;
    phoneInvalidTrade: string;
    passwordShort: string;
    passwordMismatch: string;
    fixErrors: string;
    loadFailedTitle: string;
    loadFailedBody: string;
  };
  account: {
    login: {
      email: string;
      failed: string;
      forgotPassword: string;
      noAccount: string;
      password: string;
      register: string;
      requiredFields: string;
      submit: string;
      success: string;
      subtitle: string;
      title: string;
      wrongCredentials: string;
      tooMany: string;
    };
    register: {
      confirmPassword: string;
      email: string;
      failed: string;
      haveAccount: string;
      login: string;
      name: string;
      password: string;
      passwordMismatch: string;
      passwordTooShort: string;
      phone: string;
      requiredFields: string;
      submit: string;
      success: string;
      subtitle: string;
      title: string;
      emailTaken: string;
    };
    forgot: {
      backToLogin: string;
      checkEmail: string;
      email: string;
      emailRequired: string;
      failed: string;
      sent: string;
      submit: string;
      subtitle: string;
      title: string;
    };
    reset: {
      backToLogin: string;
      confirmPassword: string;
      failed: string;
      invalidLink: string;
      password: string;
      passwordMismatch: string;
      passwordRequired: string;
      passwordTooShort: string;
      submit: string;
      success: string;
      successMessage: string;
      subtitle: string;
      title: string;
      linkBroken: string;
      linkBrokenBody: string;
      askAgain: string;
    };
    dashboard: {
      browseProducts: string;
      changePassword: string;
      confirmPassword: string;
      currentPassword: string;
      email: string;
      greeting: string;
      loadFailed: string;
      logout: string;
      newPassword: string;
      noOrders: string;
      orderDate: string;
      orderItems: string;
      orderStatus: string;
      orderTotal: string;
      paymentMethod: string;
      phone: string;
      profile: string;
      title: string;
      update: string;
      yourOrders: string;
    };
    orders: {
      askAboutOrder: string;
      backToDashboard: string;
      deliveryDetails: string;
      enquireMessage: string;
      items: string;
      loadFailed: string;
      notFound: string;
      notFoundMessage: string;
      orderNumber: string;
      orderSummary: string;
      paymentCompleted: string;
      paymentDetails: string;
      paymentPending: string;
      placedOn: string;
      statusTimeline: string;
      subtotal: string;
      title: string;
      total: string;
      each: string;
      payNow: string;
      placedTitle: string;
      placedBody: string;
      paymentMethods: {
        cod: string;
        bank: string;
        esewa: string;
        khalti: string;
        fonepay: string;
      };
    };
    orderStatuses: {
      pending: string;
      confirmed: string;
      shipped: string;
      delivered: string;
      cancelled: string;
    };
    deliveryZones: {
      thamel: string;
      jhamsikhel: string;
      gongabu: string;
      shipping: string;
    };
    nav: {
      label: string;
      orders: string;
      wishlist: string;
      password: string;
    };
    password: {
      title: string;
      subtitle: string;
      wrongCurrent: string;
      success: string;
      successBody: string;
      failed: string;
      backToAccount: string;
    };
    wishlist: {
      title: string;
      intro: string;
      empty: string;
      emptyHint: string;
      browse: string;
      remove: string;
    };
  };
  cart: {
    addedToCart: string;
    addFailed: string;
    checkout: string;
    continueShopping: string;
    emptyMessage: string;
    item: string;
    items: string;
    keepShopping: string;
    perUnit: string;
    price: string;
    quantity: string;
    remove: string;
    subtotal: string;
    summary: string;
    title: string;
    updateCart: string;
    variation: string;
    removeItem: string;
    quantityFor: string;
    removed: string;
    emptyHint: string;
    maxNote: string;
  };
  checkout: {
    address: string;
    cod: string;
    deliveryInfo: string;
    failed: string;
    /** "Checkout by Fonepay" — brand name, kept in English in both locales. */
    fonepay: string;
    fonepayHint: string;
    fullName: string;
    invalidPhone: string;
    notes: string;
    orderPlaced: string;
    orderSummary: string;
    paymentMethod: string;
    phone: string;
    placeOrder: string;
    processing: string;
    requiredFields: string;
    selectZone: string;
    subtotal: string;
    summary: string;
    title: string;
    total: string;
    viewOrder: string;
    zone: string;
    backToCart: string;
    errorTitle: string;
    errorHint: string;
    phoneHint: string;
    addressHint: string;
  };
  /** Fonepay Dynamic QR pay page (/checkout/pay/[orderNumber]). */
  payment: {
    amountLabel: string;
    backToOrder: string;
    checkStatus: string;
    checking: string;
    didNotOpen: string;
    hideQr: string;
    orderLabel: string;
    payLater: string;
    payWithBankApp: string;
    paymentFailed: string;
    paymentReceived: string;
    paymentTimeout: string;
    qrLoadFailed: string;
    qrScanned: string;
    scanToPay: string;
    searchBanks: string;
    showQr: string;
    title: string;
    tryAgain: string;
    waitingForPayment: string;
  };
  search: {
    title: string;
    placeholder: string;
    browsePrompt: string;
    results: string;
    noMatches: string;
    productsPlaceholder: string;
    typeProduct: string;
    typeStory: string;
    label: string;
    filterLabel: string;
    filterProducts: string;
    filterStories: string;
    noMatchesHint: string;
    browseShop: string;
    readStories: string;
  };
  breadcrumbs: {
    home: string;
    ourProducts: string;
    bundles: string;
    nature: string;
    energy: string;
    contact: string;
    catalog: string;
    search: string;
    stories: string;
  };
  collections: {
    eyebrow: string;
  };
  elements: {
    /** Element-card CTA — "Explore {name} →"; {name} is the localized element name. */
    explore: string;
  };
  emptyStates: {
    noBundlesPublished: string;
    noItemsInCollection: string;
    noProductsInCategory: string;
    noProductsMatchFilters: string;
    noStoriesInCategory: string;
  };
  filters: {
    browseCategories: string;
    allElements: string;
    allCategories: string;
    anyPrice: string;
    sortNewest: string;
    sortPriceAsc: string;
    sortPriceDesc: string;
    filters: string;
    sortBy: string;
    sortDefault: string;
    category: string;
    element: string;
    price: string;
    material: string;
    availability: string;
    readyToShip: string;
    clearAll: string;
    removeFilter: string;
    searchFor: string;
    priceBands: {
      under1000: string;
      from1000: string;
      from3000: string;
      from10000: string;
      from30000: string;
      enquiry: string;
    };
    materials: {
      wood: string;
      brassMetal: string;
      shellPearl: string;
      stoneCrystal: string;
      bambooRope: string;
      textile: string;
      clay: string;
      other: string;
    };
    /** One plain line under the family name when a material filter is on (WP-08). */
    materialLines: {
      wood: string;
      brassMetal: string;
      shellPearl: string;
      stoneCrystal: string;
      bambooRope: string;
      textile: string;
      clay: string;
      other: string;
    };
    /** Link to the /nature explainer, next to the Element filter. */
    aboutElements: string;
  };
  /** The /nature explainer page (D-47). */
  nature: {
    eyebrow: string;
    title: string;
    intro: string;
    seoDescription: string;
  };
  pagination: {
    previous: string;
    page: string;
    of: string;
    next: string;
    label: string;
  };
  services: {
    perSession: string;
    bookOnWhatsapp: string;
    confirmationNote: string;
    whatToExpect: string;
    fromSameElement: string;
    objectsYouMightLike: string;
    spotlight: string;
    enquiryFallback: string;
    practitionerHeading: string;
    practitionersHeading: string;
    practitionerTraining: string;
  };
  pages: {
    featured: string;
    pieces: string;
    bundle: string;
    featuredInStory: string;
    bundleInside: string;
    qty: string;
    objectsFrom: string;
    bundleResponseNote: string;
    bundleEnquiryMessage: string;
  };
  /** /pages/faq and the per-category FAQ section. */
  faqPage: {
    title: string;
    intro: string;
    empty: string;
    moreHeading: string;
    moreBody: string;
    contactCta: string;
    /** "Questions about {name}" — {name} is the category. */
    categoryHeading: string;
    /** Section heading per FAQ_TOPICS value. */
    topics: Record<FaqTopic, string>;
  };
  /** Homepage sections (WP-04). The magazine and material entries are the drafted copy used when the CMS leaves a field empty. */
  homeSections: {
    introTitle: string;
    introLine: string;
    introShop: string;
    introBook: string;
    wallLabel: string;
    signature: string;
    collections: string;
    collectionPieces: string;
    viewCollection: string;
    viewAll: string;
    newArrivals: string;
    byMaterial: string;
    materialLink: string;
    sessions: string;
    sessionsLine: string;
    sessionsLink: string;
    gifts: string;
    showrooms: string;
    stories: string;
    allStories: string;
    readStory: string;
    railPrev: string;
    railNext: string;
    valuesHeading: string;
    magazineA: { heading: string; text: string };
    magazineB: { heading: string; text: string };
    magazineC: { heading: string; text: string };
    materialWood: { heading: string; text: string };
    materialBrassMetal: { heading: string; text: string };
    materialShellPearl: { heading: string; text: string };
    materialBambooRope: { heading: string; text: string };
  };
  /** Home-page FAQ teaser (homeFaq module). */
  homeFaq: {
    eyebrow: string;
    heading: string;
    viewAll: string;
  };
  footer: {
    showrooms: string;
    explore: string;
    support: string;
    about: string;
    faq: string;
    contact: string;
    exchange: string;
    privacy: string;
    terms: string;
    bundles: string;
    wholesale: string;
    email: string;
    whatsapp: string;
    /** "WhatsApp {name}" — accessible name of a showroom's WhatsApp link. */
    whatsappShowroom: string;
    social: string;
    legal: string;
  };
  contact: {
    email: string;
    phone: string;
    address: string;
    showroomUpdating: string;
    whatsappShowroom: string;
    visitMessage: string;
    mapTitle: string;
    /** Showroom pages (SEO audit 2026-12). */
    hours: string;
    directions: string;
    getDirections: string;
    otherShowrooms: string;
    viewShowroom: string;
    showroomTitle: string;
    showroomLead: string;
    seoTitle: string;
    seoDescription: string;
  };
  nav: {
    search: string;
    login: string;
    createAccount: string;
    wishlist: string;
    cart: string;
    account: string;
    openMenu: string;
    close: string;
    /** Main navigation (WP-02, D-83). */
    shop: string;
    sessions: string;
    stories: string;
    showrooms: string;
    shopAll: string;
    collections: string;
    categories: string;
    byMaterial: string;
    /** D-106 families, keyed by the slug used in /products?material=. */
    materials: {
      wood: string;
      "brass-metal": string;
      "shell-pearl": string;
      "stone-crystal": string;
      "bamboo-rope": string;
      textile: string;
      clay: string;
      other: string;
    };
    primary: string;
    menu: string;
    home: string;
    myAccount: string;
    signOut: string;
    switchToEnglish: string;
    switchToNepali: string;
    language: string;
    more: string;
  };
  whatsapp: {
    enquire: string;
    defaultMessage: string;
  };
  errors: {
    title: string;
    subtitle: string;
    body: string;
    retry: string;
    backHome: string;
    notFoundTitle: string;
    notFoundBody: string;
    browseShop: string;
    searchSite: string;
  };
  memberCircle: {
    formSuccess: string;
    formError: string;
  };
  blog: {
    minRead: string;
    by: string;
    backToStories: string;
    moreStories: string;
    moreFrom: string;
    filterLabel: string;
    loadFailed: string;
  };
  wholesale: {
    title: string;
    intro: string;
    moqLabel: string; // "Minimum {n} pieces"
    moqUnset: string;
    priceOnEnquiry: string;
    enquire: string;
    enquireAbout: string; // "Enquire about {product}"
    empty: string;
    formHeading: string;
    formDescription: string;
    companyLabel: string;
    contactLabel: string;
    whatsappLabel: string;
    emailLabel: string;
    productLabel: string;
    quantityLabel: string;
    noteLabel: string;
    optional: string;
    submit: string;
    finePrint: string;
    successHeading: string;
    successMessage: string;
    formError: string;
  };
  /**
   * Search-result titles and meta descriptions for the listing pages. Each is
   * a full title (brand included) — buildMetadata emits it as-is. {name} is
   * replaced with the category / service name.
   */
  seo: {
    home: SeoCopy;
    products: SeoCopy;
    category: SeoCopy;
    energy: SeoCopy;
    service: { title: string };
    stories: SeoCopy;
    bundles: SeoCopy;
    wholesale: SeoCopy;
    contact: SeoCopy;
    search: { title: string };
    faq: SeoCopy;
  };
  reviews: {
    countOne: string;
    countMany: string;
    productHeading: string;
    serviceHeading: string;
    stars: string;
    formHeading: string;
    formIntro: string;
    rating: string;
    title: string;
    body: string;
    name: string;
    email: string;
    submit: string;
    sending: string;
    thanksHeading: string;
    thanks: string;
    pickRating: string;
    error: string;
  };
}

export interface SeoCopy {
  title: string;
  description: string;
}
