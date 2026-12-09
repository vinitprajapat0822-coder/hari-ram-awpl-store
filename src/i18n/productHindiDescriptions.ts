import { formatPackSize } from "@/lib/utils";

const instructionTranslations: Readonly<Record<string, string>> = {
  "Refer to the label for ingredients, nutrition information and storage details.": "सामग्री, पोषण संबंधी जानकारी और भंडारण विवरण के लिए लेबल देखें।",
  "Check the label for ingredients and allergen information.": "सामग्री और एलर्जी उत्पन्न करने वाले तत्वों की जानकारी के लिए लेबल देखें।",
  "Refer to the ingredient and storage information on the label.": "सामग्री और भंडारण संबंधी जानकारी लेबल पर देखें।",
  "Refer to the package for ingredients and directions.": "सामग्री और उपयोग के निर्देशों के लिए पैकेज देखें।",
  "Refer to the label for ingredients and directions.": "सामग्री और उपयोग के निर्देशों के लिए लेबल देखें।",
  "Follow the label directions.": "लेबल पर दिए गए निर्देशों का पालन करें।",
  "Refer to the label for directions and precautions.": "उपयोग के निर्देशों और सावधानियों के लिए लेबल देखें।",
  "Refer to the product label for ingredients and usage directions.": "सामग्री और उपयोग संबंधी निर्देशों के लिए उत्पाद का लेबल देखें।",
  "Check the packaging for ingredients, age guidance and usage directions.": "सामग्री, आयु-संबंधी मार्गदर्शन और उपयोग के निर्देशों के लिए पैकेजिंग देखें।",
  "Refer to the pack for ingredients, nutrition information and storage details.": "सामग्री, पोषण संबंधी जानकारी और भंडारण विवरण के लिए पैक देखें।",
  "Refer to the packaging for ingredients and directions.": "सामग्री और उपयोग के निर्देशों के लिए पैकेजिंग देखें।",
  "Follow the product label directions and precautions.": "उत्पाद के लेबल पर दिए गए निर्देशों और सावधानियों का पालन करें।",
  "Refer to the package for fragrance and ingredient details.": "सुगंध और सामग्री के विवरण के लिए पैकेज देखें।",
  "Fabric composition and care details are on the product label.": "कपड़े की संरचना और देखभाल संबंधी विवरण उत्पाद के लेबल पर दिए गए हैं।",
  "Refer to the product label for ingredients and directions.": "सामग्री और उपयोग के निर्देशों के लिए उत्पाद का लेबल देखें।"
};

export function translateProductDescriptionToHindi(
  productNameHi: string,
  brandHi: string | null,
  sourceDescription: string,
  packSize: string
): string {
  const source = sourceDescription.trim();
  if (!source) throw new Error("Missing English source description for Hindi product description.");

  const instruction = Object.keys(instructionTranslations).find((suffix) => source.endsWith(suffix)) ?? "";
  const containsInstruction = /(?:refer to|check the|follow the|fabric composition)/i.test(source);
  if (containsInstruction && !instruction) {
    throw new Error("Missing Hindi product-description instruction translation in source: " + source);
  }
  const translatedInstruction = instruction ? instructionTranslations[instruction] : "";

  const brand = brandHi?.trim() ?? "";
  let identity = productNameHi.trim();
  if (brand && !identity.startsWith(brand)) identity = brand + " " + identity;

  const pack = formatPackSize(packSize, "hi");
  if (pack && !identity.includes(pack)) identity += ", " + pack;

  return translatedInstruction ? identity + "। " + translatedInstruction : identity + "।";
}
