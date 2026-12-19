import { useEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

/** Opens every newly visited page at the top (links in the footer would otherwise keep the scroll position). */
export default function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const navType = useNavigationType();
  useEffect(() => {
    if (hash) return; // anchor links (e.g. /#kurse) scroll to their section themselves
    if (navType === "POP") return; // browser back/forward keeps the browser's own position
    window.scrollTo(0, 0);
  }, [pathname, hash, navType]);
  return null;
}
