import Link from "next/link";
import styles from "./page.module.css";
import { redirect } from "next/navigation";

export default function Home() {
  // should redirect to table page directly
    return redirect("/table");
}
