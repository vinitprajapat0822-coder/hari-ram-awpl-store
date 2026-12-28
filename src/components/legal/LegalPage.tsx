"use client";
import Link from "next/link";
import { useLanguage } from "@/i18n/useLanguage";

type LegalKind = "privacy" | "terms" | "licenses";
type Section = readonly [string, string];
const privacy: Record<"en" | "hi", readonly Section[]> = {
  en: [
    ["Information used by the app", "When you sign in, the identity provider and authentication service process the account details needed to create and maintain your session. When you place an order enquiry through the app, the information you submit may be stored in the app's order service so the enquiry, order status and delivery can be handled."],
    ["Information stored on this device", "Your cart, wishlist, language preference and customer details entered into the profile form are stored in this browser's local storage. They are not cleared by Refresh Now. Anyone with access to this browser profile may be able to view locally saved information."],
    ["Information you choose to share", "When you choose to prepare an order enquiry, the app creates a message for the messaging app you select. Review the message before sending it. The receiving service then processes the information under its own privacy terms."],
    ["Location and map links", "If you provide delivery coordinates or a landmark during an order flow, those details may be attached to the order enquiry. Map links open an external maps service only when you choose to follow them."],
    ["Payments and confirmations", "The app does not collect card details or process online payments. The store must confirm stock, current pack-label MRP and delivery before an enquiry becomes an accepted order."],
    ["Service providers", "The app uses Supabase for account authentication and order-related data services. Google sign-in involves Google. External map and messaging services apply their own privacy policies when you open them."],
    ["Your choices", "You can sign out from Settings, change language and motion preferences, and clear browser data through your browser's site settings. Clearing all site data can also remove the saved cart, wishlist and local profile details. A support report is created on-device and is not transmitted automatically."],
    ["Policy scope", "This notice describes the app's current behaviour. It is not a statement that the app is the official AWPL corporate website or that it is affiliated with or authorised by AWPL. Do not include passwords, payment credentials or sensitive personal information in feedback reports."],
  ],
  hi: [
    ["ऐप द्वारा उपयोग की जाने वाली जानकारी", "साइन-इन के समय पहचान प्रदाता और प्रमाणीकरण सेवा सत्र बनाने और बनाए रखने के लिए आवश्यक खाता जानकारी संसाधित करते हैं। ऐप से ऑर्डर पूछताछ करने पर आपके द्वारा दी गई जानकारी ऐप की ऑर्डर सेवा में सहेजी जा सकती है, ताकि पूछताछ, ऑर्डर स्थिति और डिलीवरी संभाली जा सके।"],
    ["इस डिवाइस पर सहेजी गई जानकारी", "आपकी कार्ट, इच्छा-सूची, भाषा प्राथमिकता और प्रोफ़ाइल फ़ॉर्म में दर्ज ग्राहक विवरण इस ब्राउज़र के स्थानीय स्टोरेज में रहते हैं। अभी रीफ़्रेश करें इन्हें नहीं हटाता। इस ब्राउज़र प्रोफ़ाइल तक पहुँच रखने वाला व्यक्ति स्थानीय रूप से सहेजी गई जानकारी देख सकता है।"],
    ["आपकी अनुमति से साझा जानकारी", "ऑर्डर पूछताछ तैयार करने पर ऐप आपके चुने हुए मैसेजिंग ऐप के लिए संदेश बनाता है। भेजने से पहले संदेश जाँचें। उसके बाद प्राप्त करने वाली सेवा अपनी गोपनीयता शर्तों के अनुसार जानकारी संसाधित करती है।"],
    ["लोकेशन और मैप लिंक", "ऑर्डर प्रक्रिया में डिलीवरी निर्देशांक या लैंडमार्क देने पर ये विवरण पूछताछ से जोड़े जा सकते हैं। मैप लिंक बाहरी मैप सेवा को तभी खोलते हैं जब आप स्वयं उन्हें खोलते हैं।"],
    ["भुगतान और पुष्टि", "ऐप कार्ड विवरण एकत्र नहीं करता और ऑनलाइन भुगतान संसाधित नहीं करता। पूछताछ को स्वीकृत ऑर्डर बनाने से पहले स्टोर को स्टॉक, पैक पर छपे वर्तमान एमआरपी और डिलीवरी की पुष्टि करनी होगी।"],
    ["सेवा प्रदाता", "ऐप खाता प्रमाणीकरण और ऑर्डर-संबंधित डेटा सेवाओं के लिए Supabase का उपयोग करता है। Google साइन-इन में Google शामिल होता है। बाहरी मैप और मैसेजिंग सेवाएँ खुलने पर अपनी गोपनीयता नीतियाँ लागू करती हैं।"],
    ["आपके विकल्प", "आप सेटिंग्स से साइन आउट कर सकते हैं, भाषा और मोशन प्राथमिकताएँ बदल सकते हैं तथा ब्राउज़र साइट सेटिंग्स से डेटा साफ़ कर सकते हैं। पूरा साइट डेटा साफ़ करने से कार्ट, इच्छा-सूची और स्थानीय प्रोफ़ाइल विवरण भी हट सकते हैं। सहायता रिपोर्ट डिवाइस पर बनती है और अपने आप कहीं नहीं भेजी जाती।"],
    ["नीति का दायरा", "यह सूचना ऐप के वर्तमान व्यवहार का वर्णन करती है। यह ऐप को AWPL की आधिकारिक कॉर्पोरेट वेबसाइट या AWPL से संबद्ध अथवा अधिकृत बताने का दावा नहीं करती। प्रतिक्रिया रिपोर्ट में पासवर्ड, भुगतान क्रेडेंशियल या संवेदनशील व्यक्तिगत जानकारी न लिखें।"],
  ],
};
const terms: Record<"en" | "hi", readonly Section[]> = {
  en: [
    ["Independent catalogue", "HariRam AWPL Hub is an independent catalogue and order-enquiry storefront. It is not the official AWPL corporate website and no company affiliation or authorisation is asserted."],
    ["Product information and images", "Product names, pack sizes, listed MRP, descriptions, imagery and availability are provided for catalogue discovery. Product photography is presented as supplied or verified source imagery; illustrative artwork is identified separately where applicable. Do not rely on an image alone to determine pack, shade, size or contents."],
    ["Prices, stock and order acceptance", "Listed MRP and any displayed offer are informational. Current pack-label MRP, product availability, quantity and delivery must be reconfirmed by the store. Sending an enquiry does not create an accepted order or guarantee stock."],
    ["Pilot delivery and payment", "The current service area is limited to the Sikar, Rajasthan pilot. Delivery coverage, charges and timing require confirmation. The app does not collect online payments; payment is arranged directly with the store under the confirmed order terms."],
    ["Accounts and responsible use", "Keep your account credentials private and use the app only for lawful catalogue browsing and genuine enquiries. Do not submit another person's personal details without permission or place passwords, payment credentials or sensitive information in feedback reports."],
    ["Availability and changes", "The site, catalogue and app features may be updated, interrupted or withdrawn. Offline catalogue files may not reflect the most recent online price or availability. Verify details before relying on them."],
    ["External services", "Google sign-in, map links, messaging services and other external destinations are governed by their respective providers' terms. You choose whether to open and use those services."],
    ["Contact and support", "Use the in-app Help Center to prepare a structured issue report. Reports are created locally and are not automatically sent; review and share them using a channel you choose."],
  ],
  hi: [
    ["स्वतंत्र कैटलॉग", "HariRam AWPL Hub एक स्वतंत्र कैटलॉग और ऑर्डर पूछताछ स्टोरफ़्रंट है। यह AWPL की आधिकारिक कॉर्पोरेट वेबसाइट नहीं है और कंपनी से संबद्धता या प्राधिकरण का कोई दावा नहीं किया जाता।"],
    ["उत्पाद जानकारी और चित्र", "उत्पाद नाम, पैक आकार, सूचीबद्ध एमआरपी, विवरण, चित्र और उपलब्धता कैटलॉग देखने के लिए दिए जाते हैं। उत्पाद फ़ोटोग्राफ़ी स्रोत के अनुसार प्रस्तुत होती है; जहाँ आवश्यक हो उदाहरणात्मक कलाकृति अलग बताई जाती है। केवल चित्र देखकर पैक, शेड, आकार या सामग्री तय न करें।"],
    ["मूल्य, स्टॉक और ऑर्डर स्वीकृति", "सूचीबद्ध एमआरपी और दिखाया गया ऑफ़र जानकारी के लिए है। पैक पर छपे वर्तमान एमआरपी, उपलब्धता, मात्रा और डिलीवरी की पुष्टि स्टोर करेगा। पूछताछ भेजना स्वीकृत ऑर्डर या स्टॉक की गारंटी नहीं है।"],
    ["पायलट डिलीवरी और भुगतान", "वर्तमान सेवा क्षेत्र सीकर, राजस्थान पायलट तक सीमित है। डिलीवरी क्षेत्र, शुल्क और समय की पुष्टि आवश्यक है। ऐप ऑनलाइन भुगतान नहीं लेता; पुष्टि किए गए ऑर्डर की शर्तों के अनुसार भुगतान सीधे स्टोर को किया जाता है।"],
    ["खाते और जिम्मेदार उपयोग", "अपने खाता क्रेडेंशियल निजी रखें और ऐप का उपयोग वैध कैटलॉग देखने और वास्तविक पूछताछ के लिए करें। अनुमति के बिना किसी अन्य व्यक्ति का व्यक्तिगत विवरण न दें और प्रतिक्रिया रिपोर्ट में पासवर्ड, भुगतान क्रेडेंशियल या संवेदनशील जानकारी न डालें।"],
    ["उपलब्धता और बदलाव", "साइट, कैटलॉग और ऐप सुविधाएँ अपडेट, बाधित या बंद हो सकती हैं। ऑफ़लाइन कैटलॉग में नवीनतम ऑनलाइन मूल्य या उपलब्धता न हो सकती है। भरोसा करने से पहले विवरण की पुष्टि करें।"],
    ["बाहरी सेवाएँ", "Google साइन-इन, मैप लिंक, मैसेजिंग सेवाएँ और अन्य बाहरी साइटें अपने प्रदाताओं की शर्तों के अधीन हैं। उन सेवाओं को खोलना और उपयोग करना आपका निर्णय है।"],
    ["सहायता", "संरचित समस्या रिपोर्ट तैयार करने के लिए ऐप के सहायता केंद्र का उपयोग करें। रिपोर्ट स्थानीय रूप से बनती है और अपने आप नहीं भेजी जाती; समीक्षा करके अपने चुने हुए माध्यम से साझा करें।"],
  ],
};
const dependencies = [
  ["Next.js", "16.4.6", "MIT", "https://github.com/vercel/next.js/blob/canary/license.md", "https://www.npmjs.com/package/next"],
  ["React", "19.3.1", "MIT", "https://github.com/facebook/react/blob/main/LICENSE", "https://www.npmjs.com/package/react"],
  ["React DOM", "19.3.1", "MIT", "https://github.com/facebook/react/blob/main/LICENSE", "https://www.npmjs.com/package/react-dom"],
  ["Supabase JavaScript", "2.109.0", "MIT", "https://github.com/supabase/supabase-js/blob/master/LICENSE", "https://www.npmjs.com/package/@supabase/supabase-js"],
  ["Capacitor Core", "6.2.1", "MIT", "https://github.com/ionic-team/capacitor/blob/main/LICENSE", "https://www.npmjs.com/package/@capacitor/core"],
  ["Capacitor App", "6.0.3", "MIT", "https://github.com/ionic-team/capacitor/blob/main/LICENSE", "https://www.npmjs.com/package/@capacitor/app"],
  ["Capacitor Browser", "6.0.6", "MIT", "https://github.com/ionic-team/capacitor/blob/main/LICENSE", "https://www.npmjs.com/package/@capacitor/browser"],
  ["Capacitor Geolocation", "6.1.1", "MIT", "https://github.com/ionic-team/capacitor-plugins/blob/main/geolocation/LICENSE", "https://www.npmjs.com/package/@capacitor/geolocation"],
  ["Liquid Glass UI", "0.3.20", "MIT", "https://www.npmjs.com/package/@zakisheriff/liquid-glass", "https://www.npmjs.com/package/@zakisheriff/liquid-glass"],
  ["Framer Motion", "11.18.2", "MIT", "https://github.com/motiondivision/motion/blob/main/LICENSE.md", "https://www.npmjs.com/package/framer-motion"],
  ["Zustand", "4.5.7", "MIT", "https://github.com/pmndrs/zustand/blob/main/LICENSE", "https://www.npmjs.com/package/zustand"],
  ["Lucide React", "0.424.0", "ISC", "https://github.com/lucide-icons/lucide/blob/main/LICENSE", "https://www.npmjs.com/package/lucide-react"],
  ["clsx", "2.1.1", "MIT", "https://github.com/lukeed/clsx/blob/master/license", "https://www.npmjs.com/package/clsx"],
  ["tailwind-merge", "2.6.1", "MIT", "https://github.com/dcastil/tailwind-merge/blob/main/LICENSE.md", "https://www.npmjs.com/package/tailwind-merge"],
] as const;

export default function LegalPage({ kind }: { kind: LegalKind }) {
  const { lang } = useLanguage();
  const isHindi = lang === "hi";
  const content = kind === "privacy" ? privacy[lang] : terms[lang];
  const title = kind === "privacy" ? (isHindi ? "गोपनीयता नीति" : "Privacy Policy")
    : kind === "terms" ? (isHindi ? "उपयोग की शर्तें" : "Terms of Use")
      : (isHindi ? "तृतीय-पक्ष लाइसेंस" : "Third-Party Licenses");

  return <main className="mx-auto min-h-[70vh] max-w-4xl px-4 pb-28 pt-8 sm:px-6">
    <Link href="/settings/" className="text-xs font-bold text-[#C69B3C]">{isHindi ? "← सेटिंग्स पर वापस" : "← Back to Settings"}</Link>
    <section className="mt-6 rounded-[26px] border border-[#C69B3C]/20 bg-[#1A2E22]/85 p-6 shadow-xl backdrop-blur-xl sm:p-8">
      <p className="text-[10px] font-black uppercase tracking-[.2em] text-[#C69B3C]">{isHindi ? "कानूनी जानकारी" : "LEGAL INFORMATION"}</p>
      <h1 className="mt-2 text-2xl font-black text-[#FAF8F5] sm:text-3xl">{title}</h1>
      {kind === "licenses" ? <>
        <p className="mt-3 text-sm leading-6 text-[#FAF8F5]/60">{isHindi ? "यह मुख्य रनटाइम निर्भरताओं की सूची है। सटीक संस्करण और ट्रांज़िटिव निर्भरताएँ package-lock.json में दर्ज हैं। जहाँ लाइसेंस निश्चित रूप से सूचीबद्ध नहीं है, वहाँ प्रकाशक का लाइसेंस देखें।" : "This is a list of primary runtime dependencies. Exact versions and transitive dependencies are recorded in package-lock.json. Where a licence is not stated here, consult the publisher's current package metadata."}</p>
        <div className="mt-6 space-y-2">{dependencies.map(([name, version, license, source, packageUrl]) => <article key={name} className="flex flex-col gap-2 rounded-xl border border-white/10 bg-black/10 p-3 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1"><h2 className="text-xs font-black text-[#FAF8F5]">{name}</h2><p className="mt-1 text-[10px] text-[#FAF8F5]/55">{version} · {isHindi ? "लाइसेंस" : "Licence"}: {license}</p></div>
          <div className="flex gap-3 text-[10px] font-bold text-[#C69B3C]"><a href={source} target="_blank" rel="noopener noreferrer">{isHindi ? "लाइसेंस" : "Licence"}</a><a href={packageUrl} target="_blank" rel="noopener noreferrer">{isHindi ? "पैकेज" : "Package"}</a></div>
        </article>)}</div>
        <p className="mt-6 text-xs leading-6 text-[#FAF8F5]/50">{isHindi ? "सभी तृतीय-पक्ष नाम और ट्रेडमार्क उनके संबंधित स्वामियों के हैं। निर्भरताओं के संस्करण बदलने पर लाइसेंस विवरण भी बदल सकते हैं।" : "All third-party names and trademarks belong to their respective owners. Licence details may change as dependency versions are updated."}</p>
      </> : <>
        <p className="mt-3 text-xs text-[#FAF8F5]/45">{isHindi ? "ऐप के वर्तमान व्यवहार की जानकारी।" : kind === "privacy" ? "Summary of the app's current data handling." : "Please read this information before using the app."}</p>
        <div className="mt-7 space-y-6">{content.map(([heading, body]) => <section key={heading}><h2 className="text-sm font-black text-[#FAF8F5]">{heading}</h2><p className="mt-2 text-sm leading-7 text-[#FAF8F5]/65">{body}</p></section>)}</div>
        {kind === "privacy" && <p className="mt-8 rounded-xl border border-[#C69B3C]/20 bg-[#C69B3C]/[0.06] p-4 text-xs leading-6 text-[#FAF8F5]/65">{isHindi ? "यह सूचना सामान्य ऐप जानकारी है; किसी विशिष्ट कानूनी स्थिति पर सलाह नहीं है।" : "This is general app information, not advice on a specific legal situation."}</p>}
      </>}
      <nav className="mt-7 flex flex-wrap gap-4 text-xs font-bold text-[#C69B3C]">
        {kind !== "terms" && <Link href="/terms/">{isHindi ? "उपयोग की शर्तें" : "Terms of Use"}</Link>}
        {kind !== "privacy" && <Link href="/privacy/">{isHindi ? "गोपनीयता नीति" : "Privacy Policy"}</Link>}
        {kind !== "licenses" && <Link href="/licenses/">{isHindi ? "तृतीय-पक्ष लाइसेंस" : "Third-Party Licenses"}</Link>}
        <Link href="/help/">{isHindi ? "सहायता केंद्र" : "Help Center"}</Link>
      </nav>
    </section>
  </main>;
}
