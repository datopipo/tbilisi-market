import type { Localized } from "./types";

/**
 * Help and company pages. Plain content blocks in both languages.
 * Policies are demo text for a demo store and are marked as such on the page.
 */
export type Block = { h?: Localized; p?: Localized; list?: Localized[] };
export type InfoPage = { title: Localized; intro: Localized; blocks: Block[]; widget?: "districts" | "contact" | "seller"; demoNote?: boolean };

const L = (ka: string, en: string): Localized => ({ ka, en });

export const INFO_PAGES: Record<string, InfoPage> = {
  "help/delivery": {
    title: L("მიტანის პირობები", "Delivery information"),
    intro: L("აირჩიე უბანი და შეადარე მიტანის ვარიანტები შეკვეთის გაფორმებისას.", "Choose your district and compare available services at checkout."),
    demoNote: true,
    blocks: [
      { h: L("მიტანის საფასური", "Delivery fee"), p: L("ვადა და ფასი დამოკიდებულია კალათაზე, მისამართსა და არჩეულ სერვისზე. გადახდამდე ნახავ საბოლოო თანხას.", "Timing and price depend on your cart, destination and service. The final amount is shown before payment.") },
      { h: L("მსხვილი ტექნიკა", "Large appliances"), p: L("მაცივრები, სარეცხი და ჭურჭლის სარეცხი მანქანები მოგვაქვს ბინამდე. მონტაჟი ცალკე სერვისია.", "Fridges, washing machines and dishwashers are carried to your door. Installation is a separate service.") },
    ],
  },
  "help/returns": {
    title: L("დაბრუნება და გაცვლა", "Returns and exchanges"),
    intro: L("პროდუქტის დაბრუნება შეგიძლია მიღებიდან 14 დღის განმავლობაში.", "You can return a product within 14 days of receiving it."),
    demoNote: true,
    blocks: [
      { h: L("პირობები", "Conditions"), list: [L("ნივთი უნდა იყოს გამოუყენებელი და ორიგინალ შეფუთვაში.", "The item must be unused and in its original packaging."), L("შეინახე ქვითარი ან შეკვეთის ნომერი.", "Keep your receipt or order number."), L("ჰიგიენური ნივთები და გახსნილი კოსმეტიკა არ ბრუნდება.", "Hygiene items and opened cosmetics can't be returned.")] },
      { h: L("როგორ დავაბრუნო", "How to return"), list: [L("დაგვირეკე ან მოგვწერე შეკვეთის ნომრით.", "Call or write to us with your order number."), L("კურიერი უფასოდ წამოიღებს ნივთს შენი მისამართიდან.", "A courier collects the item from your address for free."), L("თანხა გადმოირიცხება 5 სამუშაო დღეში.", "Your refund arrives within 5 working days.")] },
      { h: L("გარანტია", "Warranty"), p: L("გარანტიის ვადა მითითებულია პროდუქტის მახასიათებლებში. გარანტიული შემთხვევისას დაგვიკავშირდი.", "The warranty period is listed in each product's specifications. Contact us for a warranty claim.") },
    ],
  },
  "help/payment": {
    title: L("გადახდის მეთოდები", "Payment methods"),
    intro: L("გადაიხადე ბარათით ონლაინ ან ნაღდი ფულით მიტანისას.", "Pay by card online or in cash on delivery."),
    demoNote: true,
    blocks: [
      { h: L("ბარათით", "By card"), p: L("Visa, Mastercard და Apple Pay. ამ სადემონსტრაციო ვერსიაში ბარათით გადახდა სიმულირებულია: ბარათის მონაცემებს არ ვითხოვთ და არ ვინახავთ.", "Visa, Mastercard and Apple Pay. In this demo, card payment is simulated: no card details are requested or stored.") },
      { h: L("ნაღდით მიტანისას", "Cash on delivery"), p: L("გადაუხადე კურიერს პროდუქტის მიღებისას. სასურველია ზუსტი თანხა.", "Pay the courier when your order arrives. Exact change is appreciated.") },
    ],
  },
  "help/contact": {
    title: L("კონტაქტი", "Contact us"),
    intro: L("ყოველდღე 09:00–22:00. ვპასუხობთ ქართულად და ინგლისურად.", "Daily 09:00–22:00. We answer in Georgian and English."),
    widget: "contact",
    demoNote: true,
    blocks: [],
  },
  about: {
    title: L("ჩვენ შესახებ", "About us"),
    intro: L("თბილისი მარკეტი არის ონლაინ მაღაზია, რომელიც ქალაქს ტექნიკით, სახლის ნივთებით და ქართული ნაწარმით ამარაგებს — სწრაფად და სანდოდ.", "Tbilisi Market is an online store bringing the city electronics, homeware and Georgian-made goods, quickly and reliably."),
    demoNote: true,
    blocks: [
      { h: L("რას ვაკეთებთ", "What we do"), list: [L("ვყიდით ოფიციალური გარანტიის მქონე ტექნიკას.", "We sell electronics with official warranties."), L("მხარს ვუჭერთ ქართველ ოსტატებს და მწარმოებლებს.", "We support Georgian makers and craftspeople."), L("ვაწვდით დღესვე, ყველა უბანში.", "We deliver the same day, to every district.")] },
    ],
  },
  careers: {
    title: L("ვაკანსიები", "Careers"),
    intro: L("ვეძებთ კურიერებს, საწყობის თანამშრომლებს და მომხმარებელთა მხარდაჭერის სპეციალისტებს.", "We're looking for couriers, warehouse staff and customer support specialists."),
    demoNote: true,
    blocks: [{ p: L("გამოგვიგზავნე CV მისამართზე jobs@tbilisimarket.ge (სადემო მისამართი).", "Send your CV to jobs@tbilisimarket.ge (demo address).") }],
  },
  sell: {
    title: L("გაყიდე მარკეტზე", "Sell on Market"),
    intro: L("ხარ მწარმოებელი ან მაღაზია? განათავსე პროდუქტები თბილისი მარკეტზე და მიწოდება ჩვენ ავიღოთ.", "Are you a maker or a shop? List your products on Tbilisi Market and let us handle delivery."),
    demoNote: true,
    widget: "seller",
    blocks: [
      { h: L("როგორ დავიწყო", "How to start"), list: [L("შეავსე პროდუქტების იმპორტის შაბლონი (Excel).", "Fill in the product import template (Excel)."), L("გამოგვიგზავნე ფაილი — შევამოწმებთ და ანგარიშს დაგიბრუნებთ.", "Send us the file. We check it and send you a report."), L("პროდუქტები საიტზე გამოჩნდება იმავე დღეს.", "Your products go live the same day.")] },
      { p: L("ქართული ნაწარმი ავტომატურად იღებს ნიშანს „დამზადებულია საქართველოში“.", "Georgian-made goods automatically get the “Made in Georgia” badge.") },
    ],
  },
  privacy: {
    title: L("კონფიდენციალურობა", "Privacy"),
    intro: L("ეს სადემონსტრაციო ვერსია მონაცემებს სერვერზე არ აგზავნის. კალათა, სურვილები, პროფილი და შეკვეთები ინახება მხოლოდ შენს ბრაუზერში.", "This demo sends no data to a server. Your cart, wishlist, profile and orders stay in your browser only."),
    demoNote: true,
    blocks: [
      { h: L("რას ვინახავთ", "What we store"), list: [L("ენის, უბნის და კალათის არჩევანს — ბრაუზერის localStorage-ში.", "Your language, district and cart choices, in the browser's localStorage."), L("შეკვეთის ფორმის მონაცემებს — მხოლოდ თუ მონიშნავ „დაიმახსოვრე“.", "Checkout details, only if you tick “Remember”."), L("ბარათის მონაცემებს არასდროს.", "Card details, never.")] },
      { h: L("როგორ წავშალო", "How to delete it"), p: L("გაასუფთავე საიტის მონაცემები ბრაუზერის პარამეტრებში.", "Clear this site's data in your browser settings.") },
    ],
  },
  terms: {
    title: L("წესები და პირობები", "Terms and conditions"),
    intro: L("სადემონსტრაციო პროექტი: შეკვეთები, გადახდები, ფასები და შეფასებები არ არის რეალური.", "Demo project: orders, payments, prices and ratings are not real."),
    demoNote: true,
    blocks: [
      { list: [L("ფასები მითითებულია ლარში და მოიცავს დღგ-ს.", "Prices are in lari and include VAT."), L("მიტანის საფასური და დრო დამოკიდებულია უბანზე.", "Delivery fees and times depend on the district."), L("დაბრუნების წესი იხილე გვერდზე „დაბრუნება და გაცვლა“.", "See “Returns and exchanges” for the return policy.")] },
    ],
  },
};

export const INFO_KEYS = Object.keys(INFO_PAGES);
