/**
 * The brand: "თბილისი" set in plum, followed by a butter price tag that reads "მარკეტი".
 * A price tag is the most market-native object there is, and it reads at any size.
 * Built from text and CSS so it stays crisp and uses the site's Georgian font.
 */
export function BrandLogo({ height = 44, tone = "default" }: { height?: number; tone?: "default" | "light" }) {
  const size = Math.round(height * 0.44);
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap font-sans font-bold leading-none tracking-tight ${tone === "light" ? "text-paper" : "text-plum"}`}
      style={{ fontSize: size, gap: size * 0.32 }}
    >
      <span>თბილისი</span>
      <span
        className="relative inline-flex items-center bg-butter text-plum"
        style={{
          paddingLeft: size * 0.95,
          paddingRight: size * 0.5,
          height: size * 1.55,
          borderRadius: size * 0.28,
          clipPath: `polygon(${size * 0.55}px 0, 100% 0, 100% 100%, ${size * 0.55}px 100%, 0 50%)`,
        }}
      >
        {/* the tag's string hole */}
        <span
          aria-hidden="true"
          className="absolute rounded-full bg-paper"
          style={{ left: size * 0.42, top: "50%", width: size * 0.26, height: size * 0.26, transform: "translateY(-50%)" }}
        />
        მარკეტი
      </span>
    </span>
  );
}
