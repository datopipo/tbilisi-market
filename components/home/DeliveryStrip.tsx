"use client";

import { useStore } from "@/components/providers/StoreProvider";
import { BoltIcon, ClockIcon, ReturnIcon, TruckIcon, WalletIcon } from "@/components/ui/icons";
import { DISTRICTS, FREE_DELIVERY_THRESHOLD, SAME_DAY_CUTOFF_HOUR } from "@/lib/delivery";
import { formatPrice } from "@/lib/format";

export function ValueProps() {
  const { t } = useStore();
  const items = [
    { icon: BoltIcon, title: t.valueFastTitle, text: t.valueFastText, tone: "bg-sky-50 text-azul" },
    { icon: TruckIcon, title: t.valueFreeTitle, text: t.valueFreeText, tone: "bg-mint-50 text-leaf" },
    { icon: ReturnIcon, title: t.valueReturnTitle, text: t.valueReturnText, tone: "bg-rose-50 text-rose-700" },
    { icon: WalletIcon, title: t.valueCashTitle, text: t.valueCashText, tone: "bg-ochre-50 text-ochre-700" },
  ];
  return (
    <ul className="no-scrollbar mx-auto mt-3 flex max-w-7xl gap-2 overflow-x-auto px-4 sm:mt-4 sm:px-6 lg:grid lg:grid-cols-4 lg:gap-4 lg:overflow-visible">
      {items.map(({ icon: Icon, title, text, tone }) => (
        <li key={title} className="flex shrink-0 items-center gap-2.5 rounded-full border border-line/70 bg-card py-1.5 pl-1.5 pr-4 lg:min-w-0 lg:gap-3 lg:rounded-[20px] lg:p-3 lg:px-4">
          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full lg:h-10 lg:w-10 ${tone}`}>
            <Icon size={18} />
          </span>
          <span className="min-w-0">
            <span className="block whitespace-nowrap text-sm font-semibold leading-tight text-ink lg:whitespace-normal">{title}</span>
            <span className="hidden text-xs text-ink-3 lg:block">{text}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Delivery panel: pick a district and see its window and fee. */
export function DeliveryStrip() {
  const { t, lang, district, setDistrictId } = useStore();

  return (
    <section aria-labelledby="delivery-title" className="mx-auto mt-12 max-w-7xl px-4 sm:mt-16 sm:px-6">
      <div className="overflow-hidden rounded-[28px] border border-line bg-card">
        <div className="grid gap-6 p-5 sm:p-8 lg:grid-cols-[1fr_1.4fr] lg:items-center">
          <div>
            <h2 id="delivery-title" className="font-display text-2xl font-semibold tracking-tight sm:text-[28px]">{t.deliveryStripTitle}</h2>
            <p className="mt-1 text-sm text-ink-3">{t.districtHint}</p>
            <p className="mt-3 text-sm text-ink-2">{lang==="ka"?"შეკვეთის გაფორმებისას ნახავ ხელმისაწვდომ სერვისებს, ვადას და საბოლოო ფასს.":"Checkout shows available services, delivery times and the final price."}</p>
          </div>

          <fieldset className="min-w-0">
            <legend className="mb-3 text-sm font-semibold text-ink">{t.chooseDistrict}</legend>
            <div className="flex flex-wrap gap-2">
              {DISTRICTS.map((d) => {
                const selected = d.id === district.id;
                return (
                  <label
                    key={d.id}
                    className={`cursor-pointer rounded-full border px-4 py-3 text-sm transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-azul has-[:focus-visible]:ring-offset-2 ${
                      selected ? "border-plum bg-plum text-white shadow-sm" : "border-line bg-paper text-ink hover:border-ink-3"
                    }`}
                  >
                    <input type="radio" name="delivery-district" value={d.id} checked={selected} onChange={() => setDistrictId(d.id)} className="sr-only" />
                    <span className="font-semibold">{d.name[lang]}</span>
                    
                  </label>
                );
              })}
            </div>
          </fieldset>
        </div>
      </div>
    </section>
  );
}
