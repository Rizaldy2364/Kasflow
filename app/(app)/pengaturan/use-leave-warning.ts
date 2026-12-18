import { useContext, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { NavigationGuard } from "@/components/app-navigation";

export function useLeaveWarning(dirty: boolean, busy: boolean) {
  const router = useRouter();
  const guardRef = useContext(NavigationGuard);
  const exiting = useRef(false);
  const [destination, setDestination] = useState<() => void>();

  useEffect(() => {
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) {
      if (exiting.current) return;
      event.preventDefault();
      event.returnValue = true;
    }
    if (guardRef) guardRef.current = href => {
      if (!busy) setDestination(() => () => router.push(href));
    };
    // Same-document Back/Forward does not fire beforeunload.
    const navigation = (window as Window & { navigation?: EventTarget & { traverseTo: (key: string) => void } }).navigation;
    function traverse(event: Event) {
      const { navigationType, destination } = event as Event & {
        navigationType: string; destination: { key: string; sameDocument: boolean };
      };
      if (navigationType !== "traverse" || !destination.sameDocument || !event.cancelable) return;
      event.preventDefault();
      if (!busy) setDestination(() => () => navigation?.traverseTo(destination.key));
    }
    navigation?.addEventListener("navigate", traverse);
    window.addEventListener("beforeunload", warn);
    return () => {
      if (guardRef) guardRef.current = null;
      navigation?.removeEventListener("navigate", traverse);
      window.removeEventListener("beforeunload", warn);
    };
  }, [dirty, busy, guardRef, router]);

  return {
    destination,
    navigate: (href: string) => {
      if (busy) return;
      if (dirty) setDestination(() => () => router.push(href));
      else router.push(href);
    },
    stay: () => setDestination(undefined),
    onExit: () => { exiting.current = true; },
  };
}
