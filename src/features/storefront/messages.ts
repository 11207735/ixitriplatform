import type { StoreLocale } from "./types";
const en = {
  tagline: "A little Morocco, taken home.",
  collection: "The collection",
  how: "How Etsy works",
  demo: "Demo storefront",
  preview:
    "Sample products and imagery. Visits and clicks are not recorded. Etsy listings and coupons are not connected.",
  eyebrow: "A LOCAL CONNECTION. A LASTING MEMORY.",
  welcome: (name: string) => `Welcome to ${name}’s Moroccan Store.`,
  intro:
    "Thoughtful travel memories and artisan-inspired finds, shared by your local guide. Keep a little of the journey with you.",
  guide: "Shared by your guide",
  preference: "Guide’s preferred language",
  curated: "From the journey, for the memories.",
  heroNote: "AI-generated sample photography · not actual Etsy merchandise",
  code: "Your guide’s promo code",
  copy: "Copy Promo Code",
  copied: "Code copied",
  copyFailed:
    "Clipboard unavailable. Select the displayed code to copy manually.",
  coupon:
    "Enter this code at Etsy checkout only if an active, applicable coupon is confirmed. No discount is promised in this preview.",
  discount: "$1 OFF on Etsy",
  discountScope:
    "Verified for the eligible products marked below. Check applicability at Etsy checkout.",
  all: "All",
  english: "English Products",
  french: "Produits en Français",
  spanish: "Productos en Español",
  arabic: "المنتجات بالعربية",
  digital: "Digital Download",
  physical: "Physical Item",
  both: "All products",
  digitalTab: "Digital memories",
  physicalTab: "Artisan finds",
  catalogTitle: "Discover something worth keeping.",
  catalogIntro:
    "Digital keepsakes for your stories. Physical finds for your everyday adventures.",
  category: "Collection",
  allCategories: "All collections",
  search: "Search this store",
  placeholder: "Find your next keepsake…",
  results: "products",
  languages: "Languages",
  neutral: "Language-independent",
  price: "Sample display price",
  discountPrice: "Verified coupon price",
  view: "View This Product on Etsy",
  unavailable: "Etsy listing not connected",
  details: "Explore product",
  back: "Back to the collection",
  empty: "A different kind of keepsake awaits.",
  emptyText: "Try another language, collection or search.",
  reset: "Reset filters",
  illustration: "Illustrative cover",
  generated: "AI-generated sample photo",
  photo: "Catalog photo reference",
  unverified: "Coupon unverified",
  stepTitle: "A simple journey, all the way to Etsy.",
  step1: "Discover your keepsake",
  step1Text:
    "Explore this shared collection. Choose a digital memory or physical find.",
  step2: "Keep your guide’s code",
  step2Text:
    "Copy the promo identifier. Use it only when Etsy confirms a valid coupon.",
  step3: "Purchase on Etsy",
  step3Text:
    "Product availability, delivery, downloads and payment are handled by the Etsy seller.",
  shipping:
    "Physical item: shipping, materials and delivery must be confirmed on the real Etsy listing.",
  download:
    "Digital item: formats, access and language availability must be confirmed on the real Etsy listing.",
  footer: "Local knowledge. Lasting memories.",
  footerNote:
    "Display prices are examples. Etsy checkout determines final prices and any shipping or taxes.",
  home: "IXITRI home",
  join: "Become a partner",
  approved: "Approved guide · demo",
  pending: "This store is awaiting guide approval.",
  suspended: "This store is currently unavailable.",
  inactiveNote:
    "No storefront purchases or discount claims are enabled for this guide.",
  outTitle: "This Etsy listing isn’t connected yet.",
  outText:
    "This is a storefront preview. No approved purchase destination is configured and no outbound click has been recorded.",
  outBack: "Return to your guide’s store",
};
type Messages = {
  [K in keyof typeof en]: (typeof en)[K] extends (...args: infer A) => string
    ? (...args: A) => string
    : string;
};
export const storefrontMessages: Record<StoreLocale, Messages> = {
  en,
  fr: {
    ...en,
    tagline: "Un peu de Maroc, à emporter.",
    collection: "La collection",
    how: "Comment acheter sur Etsy",
    demo: "Boutique de démonstration",
    preview:
      "Produits et visuels illustratifs. Les visites et clics ne sont pas enregistrés. Annonces Etsy et coupons non connectés.",
    eyebrow: "UNE RENCONTRE LOCALE. UN SOUVENIR DURABLE.",
    welcome: (name) => `Bienvenue dans la boutique marocaine d’${name}.`,
    intro:
      "Des souvenirs de voyage et des créations inspirées de l’artisanat, partagés par votre guide local. Emportez un peu de votre aventure.",
    guide: "Partagé par votre guide",
    preference: "Langue préférée du guide",
    curated: "Des souvenirs à garder, des histoires à raconter.",
    heroNote:
      "Photographie illustrative générée par IA · aucun article Etsy réel",
    code: "Le code promo de votre guide",
    copy: "Copier le code promo",
    copied: "Code copié",
    copyFailed:
      "Copie indisponible. Sélectionnez le code affiché pour le copier manuellement.",
    coupon:
      "Saisissez ce code sur Etsy uniquement si un coupon actif et applicable est confirmé. Aucun rabais n’est promis dans cet aperçu.",
    discount: "1 $ DE RÉDUCTION sur Etsy",
    discountScope:
      "Vérifié pour les produits éligibles indiqués ci-dessous. Vérifiez l’applicabilité lors du paiement sur Etsy.",
    all: "Tous",
    digital: "Téléchargement numérique",
    physical: "Article physique",
    both: "Tous les produits",
    digitalTab: "Souvenirs numériques",
    physicalTab: "Créations artisanales",
    catalogTitle: "Découvrez un souvenir à garder.",
    catalogIntro:
      "Des souvenirs numériques pour vos récits. Des créations pour vos prochaines aventures.",
    category: "Collection",
    allCategories: "Toutes les collections",
    search: "Rechercher dans cette boutique",
    placeholder: "Votre prochain souvenir…",
    results: "produits",
    languages: "Langues",
    neutral: "Indépendant de la langue",
    price: "Prix affiché illustratif",
    discountPrice: "Prix avec coupon vérifié",
    view: "Voir ce produit sur Etsy",
    unavailable: "Annonce Etsy non connectée",
    details: "Découvrir le produit",
    back: "Retour à la collection",
    empty: "Un autre souvenir vous attend.",
    emptyText: "Essayez une autre langue, collection ou recherche.",
    reset: "Réinitialiser les filtres",
    illustration: "Couverture illustrative",
    generated: "Photo illustrative générée par IA",
    photo: "Visuel de référence",
    unverified: "Coupon non vérifié",
    stepTitle: "Un parcours simple, jusqu’à Etsy.",
    step1: "Trouvez votre souvenir",
    step1Text:
      "Explorez la collection. Choisissez un souvenir numérique ou un article physique.",
    step2: "Gardez le code de votre guide",
    step2Text:
      "Copiez l’identifiant promo. Utilisez-le uniquement si Etsy confirme un coupon valable.",
    step3: "Achetez sur Etsy",
    step3Text:
      "Disponibilité, livraison, téléchargements et paiement sont gérés par le vendeur Etsy.",
    shipping:
      "Article physique : matériaux, dimensions et livraison à confirmer sur l’annonce Etsy réelle.",
    download:
      "Article numérique : formats, accès et langues à confirmer sur l’annonce Etsy réelle.",
    footer: "Savoir local. Souvenirs durables.",
    footerNote:
      "Les prix affichés sont des exemples. Le paiement Etsy détermine le prix final, les frais de livraison et les taxes.",
    home: "Accueil IXITRI",
    join: "Devenir partenaire",
    approved: "Guide approuvé · démo",
    pending: "Cette boutique attend l’approbation du guide.",
    suspended: "Cette boutique est actuellement indisponible.",
    inactiveNote: "Achats et promotions ne sont pas activés pour ce guide.",
    outTitle: "Cette annonce Etsy n’est pas encore connectée.",
    outText:
      "Cette boutique est un aperçu. Aucune destination d’achat n’est approuvée et aucun clic sortant n’a été enregistré.",
    outBack: "Retour à la boutique de votre guide",
  },
  es: {
    ...en,
    tagline: "Un poco de Marruecos, para llevar.",
    collection: "La colección",
    how: "Cómo comprar en Etsy",
    demo: "Tienda de demostración",
    preview:
      "Productos e imágenes de ejemplo. No se registran visitas ni clics. Anuncios y cupones de Etsy sin conectar.",
    eyebrow: "UNA CONEXIÓN LOCAL. UN RECUERDO DURADERO.",
    welcome: (name) => `Bienvenido a la tienda marroquí de ${name}.`,
    intro:
      "Recuerdos de viaje y objetos inspirados en la artesanía, compartidos por tu guía local. Llévate un poco de la aventura.",
    guide: "Compartido por tu guía",
    preference: "Idioma preferido del guía",
    curated: "Del viaje, para tus recuerdos.",
    heroNote:
      "Fotografía de ejemplo generada por IA · no es mercancía real de Etsy",
    code: "El código promocional de tu guía",
    copy: "Copiar código promocional",
    copied: "Código copiado",
    copyFailed:
      "No se puede copiar. Selecciona el código mostrado para copiarlo manualmente.",
    coupon:
      "Introduce este código en Etsy solo si se confirma un cupón activo y aplicable. No se promete ningún descuento en esta vista previa.",
    discount: "1 $ DE DESCUENTO en Etsy",
    discountScope:
      "Verificado para los productos elegibles indicados. Comprueba la validez al pagar en Etsy.",
    all: "Todos",
    digital: "Descarga digital",
    physical: "Artículo físico",
    both: "Todos los productos",
    digitalTab: "Recuerdos digitales",
    physicalTab: "Objetos artesanales",
    catalogTitle: "Descubre algo que merece quedarse.",
    catalogIntro:
      "Recuerdos digitales para tus historias. Objetos para tus aventuras cotidianas.",
    category: "Colección",
    allCategories: "Todas las colecciones",
    search: "Buscar en esta tienda",
    placeholder: "Encuentra tu próximo recuerdo…",
    results: "productos",
    languages: "Idiomas",
    neutral: "Independiente del idioma",
    price: "Precio de ejemplo",
    discountPrice: "Precio con cupón verificado",
    view: "Ver este producto en Etsy",
    unavailable: "Anuncio de Etsy sin conectar",
    details: "Explorar producto",
    back: "Volver a la colección",
    empty: "Te espera otro tipo de recuerdo.",
    emptyText: "Prueba otro idioma, colección o búsqueda.",
    reset: "Restablecer filtros",
    illustration: "Portada ilustrativa",
    generated: "Foto de ejemplo generada por IA",
    photo: "Imagen de referencia",
    unverified: "Cupón sin verificar",
    stepTitle: "Un camino sencillo, hasta Etsy.",
    step1: "Encuentra tu recuerdo",
    step1Text:
      "Explora esta colección. Elige un recuerdo digital o un objeto físico.",
    step2: "Guarda el código de tu guía",
    step2Text:
      "Copia el identificador promocional. Úsalo solo si Etsy confirma un cupón válido.",
    step3: "Compra en Etsy",
    step3Text:
      "El vendedor de Etsy gestiona disponibilidad, envío, descargas y pago.",
    shipping:
      "Artículo físico: materiales, medidas y envío deben confirmarse en el anuncio real de Etsy.",
    download:
      "Artículo digital: formatos, acceso e idiomas deben confirmarse en el anuncio real de Etsy.",
    footer: "Conocimiento local. Recuerdos duraderos.",
    footerNote:
      "Los precios son ejemplos. Etsy determina el precio final, el envío y los impuestos.",
    home: "Inicio IXITRI",
    join: "Ser socio",
    approved: "Guía aprobado · demo",
    pending: "Esta tienda espera la aprobación del guía.",
    suspended: "Esta tienda no está disponible.",
    inactiveNote:
      "Las compras y promociones no están activadas para este guía.",
    outTitle: "Este anuncio de Etsy aún no está conectado.",
    outText:
      "Esta tienda es una vista previa. No hay destino de compra aprobado ni se ha registrado ningún clic saliente.",
    outBack: "Volver a la tienda de tu guía",
  },
  ar: {
    ...en,
    tagline: "قطعة من المغرب، ترافقك إلى البيت.",
    collection: "المجموعة",
    how: "الشراء على Etsy",
    demo: "متجر تجريبي",
    preview:
      "منتجات وصور توضيحية. لا تُسجّل الزيارات أو النقرات. روابط Etsy والقسائم غير متصلة.",
    eyebrow: "صلة محلية. ذكرى تدوم.",
    welcome: (name) => `مرحباً بك في متجر ${name} المغربي.`,
    intro:
      "ذكريات سفر رقمية وقطع مستوحاة من الحرف المغربية، يشاركها مرشدك المحلي. احتفظ بقليل من رحلتك.",
    guide: "يشاركها مرشدك",
    preference: "لغة المرشد المفضلة",
    curated: "من الرحلة، لذكرياتك.",
    heroNote: "صورة تجريبية مولّدة بالذكاء الاصطناعي وليست منتج Etsy حقيقياً",
    code: "الرمز الترويجي لمرشدك",
    copy: "نسخ الرمز الترويجي",
    copied: "تم نسخ الرمز",
    copyFailed: "النسخ غير متاح. حدّد الرمز المعروض لنسخه يدوياً.",
    coupon:
      "أدخل الرمز عند الدفع على Etsy فقط إذا تأكدت صلاحية القسيمة وانطباقها. لا نعد بأي خصم في هذا العرض.",
    discount: "خصم 1 دولار على Etsy",
    discountScope: "للمنتجات المؤهلة المحددة فقط. تحقق من الصلاحية عند الدفع.",
    all: "الكل",
    digital: "تنزيل رقمي",
    physical: "منتج ملموس",
    both: "كل المنتجات",
    digitalTab: "ذكريات رقمية",
    physicalTab: "قطع حرفية",
    catalogTitle: "اكتشف شيئاً يستحق الاحتفاظ به.",
    catalogIntro: "ذكريات رقمية لحكاياتك. وقطع لمغامراتك اليومية.",
    category: "المجموعة",
    allCategories: "كل المجموعات",
    search: "البحث في المتجر",
    placeholder: "ابحث عن ذكراك القادمة…",
    results: "منتجات",
    languages: "اللغات",
    neutral: "لا يعتمد على اللغة",
    price: "سعر تجريبي",
    discountPrice: "سعر بقسيمة موثقة",
    view: "عرض هذا المنتج على Etsy",
    unavailable: "رابط Etsy غير متصل",
    details: "استكشف المنتج",
    back: "العودة إلى المجموعة",
    empty: "ذكرى أخرى بانتظارك.",
    emptyText: "جرّب لغة أو مجموعة أو بحثاً آخر.",
    reset: "إعادة ضبط الفلاتر",
    illustration: "غلاف توضيحي",
    generated: "صورة تجريبية مولّدة بالذكاء الاصطناعي",
    photo: "صورة مرجعية",
    unverified: "القسيمة غير موثقة",
    stepTitle: "رحلة بسيطة وصولاً إلى Etsy.",
    step1: "اختر ذكراك",
    step1Text: "استكشف المجموعة واختر ذكرى رقمية أو قطعة ملموسة.",
    step2: "احتفظ برمز مرشدك",
    step2Text:
      "انسخ الرمز الترويجي واستخدمه فقط عند تأكيد Etsy صلاحية القسيمة.",
    step3: "اشترِ على Etsy",
    step3Text: "يتولى بائع Etsy التوفر والشحن والتنزيلات والدفع.",
    shipping:
      "منتج ملموس: تحقق من المواد والأبعاد والشحن في صفحة Etsy الفعلية.",
    download:
      "منتج رقمي: تحقق من التنسيقات والوصول واللغات في صفحة Etsy الفعلية.",
    footer: "معرفة محلية. ذكريات تدوم.",
    footerNote: "الأسعار أمثلة فقط. يحدد Etsy السعر النهائي والشحن والضرائب.",
    home: "الرئيسية",
    join: "انضم كشريك",
    approved: "مرشد معتمد · تجريبي",
    pending: "هذا المتجر بانتظار اعتماد المرشد.",
    suspended: "هذا المتجر غير متاح حالياً.",
    inactiveNote: "لم تُفعّل عمليات الشراء أو العروض لهذا المرشد.",
    outTitle: "رابط هذا المنتج على Etsy غير متصل بعد.",
    outText:
      "هذا عرض تجريبي. لا توجد وجهة شراء معتمدة ولم يُسجّل أي نقر خارجي.",
    outBack: "العودة إلى متجر مرشدك",
  },
};
export const categoryTranslations: Record<
  string,
  { fr: string; es: string; ar: string }
> = {
  "Desert Scrapbooks": {
    fr: "Souvenirs du désert",
    es: "Álbumes del desierto",
    ar: "ألبومات الصحراء",
  },
  "Marrakech Travel Guides": {
    fr: "Guides de Marrakech",
    es: "Guías de Marrakech",
    ar: "أدلة مراكش",
  },
  "Moroccan Memory Kits": {
    fr: "Souvenirs du Maroc",
    es: "Recuerdos de Marruecos",
    ar: "ذكريات المغرب",
  },
  "Essaouira Collections": {
    fr: "Collections d’Essaouira",
    es: "Colecciones de Essaouira",
    ar: "مجموعات الصويرة",
  },
  "Ourika Valley Memories": {
    fr: "Souvenirs de l’Ourika",
    es: "Recuerdos de Ourika",
    ar: "ذكريات أوريكا",
  },
  "Leather & Travel Accessories": {
    fr: "Cuir et accessoires de voyage",
    es: "Cuero y accesorios de viaje",
    ar: "الجلد وإكسسوارات السفر",
  },
  "Artisan Home & Gifts": {
    fr: "Artisanat et cadeaux",
    es: "Artesanía y regalos",
    ar: "الحرف والهدايا",
  },
  "Moroccan Textiles": {
    fr: "Textiles marocains",
    es: "Textiles marroquíes",
    ar: "المنسوجات المغربية",
  },
};
export function categoryLabel(category: string, locale: StoreLocale) {
  return locale === "en"
    ? category
    : (categoryTranslations[category]?.[locale] ?? category);
}
