"use client";

import Script from "next/script";
import { useEffect, useState } from "react";

/**
 * AnalyticsGate — ładuje GA4 i PostHog tylko po zgodzie na cookies.
 *
 * Audyt 2026-05-30: brak event tracking dla wizard funnel = nie wiadomo gdzie
 * klienci porzucają zgłoszenie. PostHog dodany dla session replays + funnel
 * analytics + bezpłatny tier wystarczający dla naszego ruchu (<1M zdarzeń/mc).
 *
 * Skrypty ładowane tylko gdy:
 *   1. Klucze NEXT_PUBLIC_GA_MEASUREMENT_ID / NEXT_PUBLIC_POSTHOG_KEY są ustawione
 *   2. Użytkownik wyraził zgodę przez CookieConsent komponent
 *
 * trackFunnel() z lib/analytics.ts używa window.gtag i window.posthog —
 * działa automatycznie po załadowaniu skryptów.
 */

function hasAnalyticsConsent(): boolean {
  if (typeof document === "undefined") return false;
  const entry = document.cookie
    .split("; ")
    .find((c) => c.startsWith("cookie_consent="));
  if (!entry) return false;
  const val = entry.split("=")[1];
  return val === "all" || val === "analytics";
}

interface AnalyticsGateProps {
  gaId?: string;
  posthogKey?: string;
  posthogHost?: string;
}

export default function AnalyticsGate({
  gaId,
  posthogKey,
  posthogHost = "https://eu.i.posthog.com",
}: AnalyticsGateProps) {
  const [consented, setConsented] = useState(false);

  useEffect(() => {
    setConsented(hasAnalyticsConsent());
    const onChange = (e: Event) => {
      const detail = (e as CustomEvent<{ value: string }>).detail;
      setConsented(detail?.value === "all" || detail?.value === "analytics");
    };
    window.addEventListener("cookie-consent:change", onChange);
    return () => window.removeEventListener("cookie-consent:change", onChange);
  }, []);

  if (!consented) return null;

  return (
    <>
      {/* GA4 — istniejący setup */}
      {gaId && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
            strategy="afterInteractive"
          />
          <Script id="ga4-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}',{anonymize_ip:true});`}
          </Script>
        </>
      )}

      {/* PostHog — nowy setup po audycie 2026-05-30 (funnel analytics) */}
      {posthogKey && (
        <Script id="posthog-init" strategy="afterInteractive">
          {`!function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagPayload isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug getPageViewId captureTraceFeedback captureTraceMetric".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
posthog.init('${posthogKey}', { api_host: '${posthogHost}', person_profiles: 'identified_only', capture_pageview: true, capture_pageleave: true });`}
        </Script>
      )}
    </>
  );
}
