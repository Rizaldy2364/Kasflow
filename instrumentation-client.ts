import { captureInstall } from "@/lib/install";

// The browser may offer installation before hydration or before Akun is opened.
window.addEventListener("beforeinstallprompt", captureInstall);
window.addEventListener("appinstalled", captureInstall);
