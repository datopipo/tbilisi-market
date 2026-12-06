import { redirect } from "next/navigation";

/** The profile & addresses page is retired: "Account" now opens the sign-in pop-up instead. */
export default function Page() {
  redirect("/?signin=open");
}
