// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import Script from "next/script";
import { useSyncExternalStore } from "react";

// PostHog ładowany wyłącznie po zgodzie na cookies analityczne. GA4 ładuje TagGoogle (jeden gtag.js z Google Ads).

function hasAnalyticsConsent(): boolean {
  if (typeof document === "undefined") return false;
  const entry = document.cookie
    .split("; ")
    .find((c) => c.startsWith("cookie_consent="));
  if (!entry) return false;
  const val = entry.split("=")[1];
  return val === "all" || val === "analytics";
}

function subskrybujZgode(powiadom: () => void): () => void {
  window.addEventListener("cookie-consent:change", powiadom);
  return () => window.removeEventListener("cookie-consent:change", powiadom);
}

interface AnalyticsGateProps {
  posthogKey?: string;
  posthogHost?: string;
}

export default function AnalyticsGate({
  posthogKey,
  posthogHost = "https://eu.i.posthog.com",
}: AnalyticsGateProps) {
  // Zgoda czytana z ciasteczka; CookieConsent zapisuje je przed zdarzeniem zmiany.
  const consented = useSyncExternalStore(subskrybujZgode, hasAnalyticsConsent, () => false);

  if (!consented) return null;

  return (
    <>
      {posthogKey && (
        <Script id="posthog-init" strategy="afterInteractive">
          {`!function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagPayload isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug getPageViewId captureTraceFeedback captureTraceMetric".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
posthog.init('${posthogKey}', { api_host: '${posthogHost}', person_profiles: 'identified_only', capture_pageview: true, capture_pageleave: true });`}
        </Script>
      )}
    </>
  );
}
