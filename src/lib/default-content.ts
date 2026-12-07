export interface SiteContent {
  home_story: {
    packets_eyebrow: string;
    packets_title: string;
    packets_subtitle: string;
    about_eyebrow: string;
    about_title: string;
    about_description: string;
    about_image_url: string;
    pillars_image_url: string;
    pillar1_title: string;
    pillar1_desc: string;
    pillar2_title: string;
    pillar2_desc: string;
    pillar3_title: string;
    pillar3_desc: string;
    seasonal_eyebrow: string;
    seasonal_title: string;
    seasonal_tag: string;
  };
  estate_page: {
    hero_tag: string;
    hero_origin: string;
    hero_title: string;
    hero_description: string;
    hero_image_url: string;
    stat1_value: string;
    stat1_label: string;
    stat2_value: string;
    stat2_label: string;
    stat3_value: string;
    stat3_label: string;
    stat4_value: string;
    stat4_label: string;
    story1_eyebrow: string;
    story1_title: string;
    story1_body: string;
    story1_image_url: string;
    story2_eyebrow: string;
    story2_title: string;
    story2_body: string;
    story2_image_url: string;
    calendar_eyebrow: string;
    calendar_title: string;
    flush1_dates: string;
    flush1_title: string;
    flush1_desc: string;
    flush2_dates: string;
    flush2_title: string;
    flush2_desc: string;
    flush3_dates: string;
    flush3_title: string;
    flush3_desc: string;
  };
  contact_page: {
    hero_eyebrow: string;
    hero_title: string;
    hero_description: string;
    hours_label: string;
    hours_value: string;
    estate_image_url: string;
    address: string;
    email: string;
    phone: string;
    faq1_title: string;
    faq1_desc: string;
    faq2_title: string;
    faq2_desc: string;
    faq3_title: string;
    faq3_desc: string;
  };
  footer_brand: {
    eyebrow: string;
    headline: string;
    address_line: string;
    inquiry_email: string;
    copyright: string;
  };
  brand: {
    logo_url: string;
    name: string;
    tagline: string;
  };
  shipping_settings: {
    delivery_charge: number;
    free_delivery_threshold: number;
    gst_percent: number;
    other_charge_label: string;
    other_charge_amount: number;
  };
}

export const DEFAULT_SITE_CONTENT: SiteContent = {
  home_story: {
    packets_eyebrow: "SINGLE-ORIGIN PACKETS",
    packets_title: "Crafted in Upper Assam",
    packets_subtitle:
      "Every packet is nitrogen-flushed at Jagritee Production within 48 hours of sorting to lock in fresh garden aroma.",
    about_eyebrow: "ABOUT JAGRITEE PRODUCTION",
    about_title: "Assam’s Morning Mist",
    about_description:
      "“Kuwoli” means morning mist in Assamese—the quiet veil that settles over Upper Assam’s tea bushes before sunrise. At Jagritee Production, we partner directly with family-run estates to bring unblended, garden-fresh packet tea straight to your kitchen.",
    about_image_url: "/api/uploads/packets/assam-estate-mist.jpg",
    pillars_image_url: "/api/uploads/packets/kuwoli-classic.jpg",
    pillar1_title: "Single Estate",
    pillar1_desc:
      "Harvested and packed at source in Upper Assam with full lot traceability.",
    pillar2_title: "Aroma-Lock",
    pillar2_desc:
      "Recyclable kraft gable-top packets lined to preserve essential leaf oils.",
    pillar3_title: "Direct Dispatch",
    pillar3_desc:
      "Small-batch weekly dispatches so your tea never sits in a warehouse.",
    seasonal_eyebrow: "SEASONAL RELEASES",
    seasonal_title: "Check new blends",
    seasonal_tag: "2026 HARVEST · LIMITED PACKS",
  },
  estate_page: {
    hero_tag: "UPPER ASSAM · 27.47°N",
    hero_origin: "DIBRUGARH VALLEY",
    hero_title: "Our Estate",
    hero_description:
      "Where “Kuwoli”—the morning mist—meets fertile Brahmaputra river silt. Jagritee Production stewards 18 family-tended tea gardens dedicated to unblended, single-origin Assam packet teas.",
    hero_image_url: "/api/uploads/packets/assam-estate-mist.jpg",
    stat1_value: "140m",
    stat1_label: "BRAHMAPUTRA ELEVATION",
    stat2_value: "48 hrs",
    stat2_label: "PLUCK TO PACKET SEAL",
    stat3_value: "100%",
    stat3_label: "SINGLE-ORIGIN ASSAM",
    stat4_value: "18",
    stat4_label: "PARTNER FAMILY GARDENS",
    story1_eyebrow: "01 · DAWN PLUCKING",
    story1_title: "Two Leaves and a Bud",
    story1_body:
      "Plucking begins at first light while cool river mist still clings to the canopy. Selecting only the tender apical bud and top two leaves preserves natural polyphenols and bright floral aromatics.",
    story1_image_url: "/api/uploads/packets/assam-estate-mist.jpg",
    story2_eyebrow: "02 · WITHERING & PACKING",
    story2_title: "Sealed Within 48 Hours",
    story2_body:
      "Leaves wither gently on woven bamboo troughs before rolling and firing. Once sorted, each lot is packed directly at our Dibrugarh facility into gable-top kraft packets—locking in garden-fresh malt and honey notes.",
    story2_image_url: "/api/uploads/packets/gold-reserve.jpg",
    calendar_eyebrow: "HARVEST CALENDAR",
    calendar_title: "From Our Gardens to Your Teapot",
    flush1_dates: "MARCH – APRIL",
    flush1_title: "First Flush",
    flush1_desc:
      "Tender spring buds yielding pale amber liquor with crisp floral notes—featured in Silver Tips Reserve.",
    flush2_dates: "MAY – JUNE",
    flush2_title: "Second Flush",
    flush2_desc:
      "Rich, full-bodied golden-tip harvest with signature Assam malt—featured in Kuwoli Classic & Gold Reserve.",
    flush3_dates: "OCTOBER – NOVEMBER",
    flush3_title: "Autumn Flush",
    flush3_desc:
      "Mellow, copper-toned late-season leaves ideal for comforting evening cups and spiced chai blends.",
  },
  contact_page: {
    hero_eyebrow: "JAGRITEE PRODUCTION · UPPER ASSAM",
    hero_title: "Contact Us",
    hero_description:
      "Reach our Dibrugarh tea house for direct packet orders, café wholesale partnerships, or private garden tastings.",
    hours_label: "TASTING ROOM HOURS",
    hours_value: "Mon–Sat · 9:00 AM – 5:30 PM",
    estate_image_url: "/api/uploads/packets/assam-estate-mist.jpg",
    address: "Dibrugarh Tea Estate Road, Upper Assam 786001, India",
    email: "hello@kuwolitea.com",
    phone: "+91 (373) 232-4810",
    faq1_title: "Dispatch Schedule",
    faq1_desc:
      "Direct packet orders ship within 24 hours from Upper Assam with tracked nationwide delivery.",
    faq2_title: "Café Wholesale",
    faq2_desc:
      "Minimum wholesale orders start at 20 retail packets or 5kg bulk tins with sample tasting kits.",
    faq3_title: "Garden Tastings",
    faq3_desc:
      "Guided morning tastings at our Dibrugarh tea house are open Monday through Saturday by booking.",
  },
  footer_brand: {
    eyebrow: "JAGRITEE PRODUCTION",
    headline: "From Assam’s Heart To Your Cup",
    address_line: "Dibrugarh Tea Estate Road, Upper Assam 786001, India",
    inquiry_email: "hello@kuwolitea.com",
    copyright: "© 2026 Jagritee Production · Kuwoli Tea",
  },
  brand: {
    logo_url: "",
    name: "Kuwoli",
    tagline: "JAGRITEE · ASSAM",
  },
  shipping_settings: {
    delivery_charge: 49,
    free_delivery_threshold: 999,
    gst_percent: 0,
    other_charge_label: "Packaging & Handling",
    other_charge_amount: 0,
  },
};
