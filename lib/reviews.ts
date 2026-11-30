import type { Localized, Product } from "./types";

/**
 * DEMO REVIEWS. Generated deterministically for demo products that carry a demo rating.
 * They are labelled as demo data in the UI. Imported products get none until real reviews exist.
 */
export type Review = { id: string; author: string; rating: number; date: string; text: Localized };

const AUTHORS = ["ნინო კ.", "გიორგი მ.", "ანა ბ.", "დავით ჯ.", "მარიამ ლ.", "ლუკა ც.", "თამარ გ.", "საბა ხ.", "ელენე ფ.", "ირაკლი შ."];
const TEXTS: { r: number; text: Localized }[] = [
  { r: 5, text: { ka: "ზუსტად ისეთია, როგორიც აღწერაშია. მიტანა იმავე დღეს მოხდა, კურიერი ძალიან თავაზიანი იყო.", en: "Exactly as described. Delivered the same day and the courier was very polite." } },
  { r: 5, text: { ka: "ხარისხი შესანიშნავია, ფასიც კარგი. უკვე მეორედ ვყიდულობ.", en: "Great quality for the price. This is my second purchase." } },
  { r: 4, text: { ka: "კარგი პროდუქტია, თუმცა შეფუთვა ცოტა დაზიანებული მოვიდა. თავად ნივთი უნაკლოა.", en: "Good product, though the box arrived slightly dented. The item itself is perfect." } },
  { r: 4, text: { ka: "ყოველდღიურად ვიყენებ და კმაყოფილი ვარ. ინსტრუქცია ქართულადაც რომ იყოს, უკეთესი იქნებოდა.", en: "I use it every day and I'm happy. A Georgian manual would be nice." } },
  { r: 5, text: { ka: "საჩუქრად ვიყიდე და ძალიან მოეწონათ. ვაკეში 3 საათში მომიტანეს.", en: "Bought it as a gift and they loved it. Delivered to Vake within 3 hours." } },
  { r: 3, text: { ka: "ნორმალურია, მაგრამ მოლოდინი ცოტა მეტი მქონდა. მხარდაჭერამ სწრაფად მიპასუხა.", en: "It's fine, but I expected a bit more. Support replied quickly." } },
  { r: 5, text: { ka: "საუკეთესო ფასი თბილისში, რაც ვნახე. ნაღდით გადავიხადე მიტანისას, ძალიან მოსახერხებელია.", en: "Best price I found in Tbilisi. Paid cash on delivery, very convenient." } },
];

function hash(s: string) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return Math.abs(h);
}

export function demoReviews(product: Product): Review[] {
  if (product.rating === undefined || product.source === "import") return [];
  const h = hash(product.id);
  const n = 3 + (h % 2);
  const out: Review[] = [];
  for (let i = 0; i < n; i++) {
    // Keep the mix close to the product's demo rating.
    const pool = TEXTS.filter((t) => Math.abs(t.r - product.rating!) <= 1.2);
    const t = pool[(h + i * 7) % pool.length];
    const d = new Date(Date.UTC(2026, 10 - ((h + i) % 5), 1 + ((h >> (i + 2)) % 27)));
    out.push({ id: `${product.id}-r${i}`, author: AUTHORS[(h + i * 3) % AUTHORS.length], rating: t.r, date: d.toISOString().slice(0, 10), text: t.text });
  }
  return out;
}
