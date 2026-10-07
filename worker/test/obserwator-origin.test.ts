import { afterEach, describe, expect, it, vi } from "vitest";
import { CISZA_ALARMU_MS, kontrolaOriginu } from "../src/lib/obserwator-origin";
import { atrapaFetch, bazaD1, srodowisko } from "./atrapy";

afterEach(() => vi.unstubAllGlobals());

const dziala = async () => new Response("{}", { status: 200 });
const nieDziala = async () => new Response("", { status: 502 });
const brakPolaczenia = async () => { throw new Error("connect ECONNREFUSED"); };

const T0 = 1_800_000_000_000;
const KWADRANS = 15 * 60 * 1000;

function maile(wywolania: ReturnType<typeof atrapaFetch>) {
  return wywolania.filter((w) => w.adres.startsWith("https://api.resend.com/")).map((w) => JSON.parse(w.cialo) as { subject: string; to: string[] });
}

describe("Obserwator origin (INFRA-4)", () => {
  it("pojedynczy błąd nie wysyła alarmu", async () => {
    const db = bazaD1();
    const wywolania = atrapaFetch();
    await kontrolaOriginu(srodowisko(db), T0, nieDziala);
    expect(maile(wywolania)).toHaveLength(0);
    expect(db.surowa.prepare("SELECT bledy FROM kontrola_origin").all()).toEqual([{ bledy: 1 }, { bledy: 1 }]);
  });

  it("drugi błąd z rzędu wysyła jedną wiadomość o awarii, trzeci w ciszy już nie", async () => {
    const db = bazaD1();
    const wywolania = atrapaFetch();
    const env = srodowisko(db);
    await kontrolaOriginu(env, T0, brakPolaczenia);
    await kontrolaOriginu(env, T0 + KWADRANS, brakPolaczenia);
    const po2 = maile(wywolania);
    expect(po2).toHaveLength(1);
    expect(po2[0].subject).toContain("nie odpowiada");
    expect(po2[0].to).toEqual(["support@e-kancelaria.app"]);
    await kontrolaOriginu(env, T0 + 2 * KWADRANS, brakPolaczenia);
    expect(maile(wywolania)).toHaveLength(1);
  });

  it("po upływie ciszy awaria trwająca dalej jest zgłaszana ponownie", async () => {
    const db = bazaD1();
    const wywolania = atrapaFetch();
    const env = srodowisko(db);
    await kontrolaOriginu(env, T0, nieDziala);
    await kontrolaOriginu(env, T0 + KWADRANS, nieDziala);
    await kontrolaOriginu(env, T0 + KWADRANS + CISZA_ALARMU_MS + 1000, nieDziala);
    expect(maile(wywolania)).toHaveLength(2);
  });

  it("powrót po alarmie wysyła wiadomość i zeruje stan, powrót bez alarmu jest cichy", async () => {
    const db = bazaD1();
    const wywolania = atrapaFetch();
    const env = srodowisko(db);
    await kontrolaOriginu(env, T0, nieDziala);
    await kontrolaOriginu(env, T0 + KWADRANS, nieDziala);
    await kontrolaOriginu(env, T0 + 2 * KWADRANS, dziala);
    const m = maile(wywolania);
    expect(m).toHaveLength(2);
    expect(m[1].subject).toContain("odpowiada ponownie");
    expect(db.surowa.prepare("SELECT bledy, od, ostatni_alarm FROM kontrola_origin").all())
      .toEqual([{ bledy: 0, od: null, ostatni_alarm: null }, { bledy: 0, od: null, ostatni_alarm: null }]);

    const cicha = bazaD1();
    const wywolania2 = atrapaFetch();
    await kontrolaOriginu(srodowisko(cicha), T0, nieDziala);
    await kontrolaOriginu(srodowisko(cicha), T0 + KWADRANS, dziala);
    expect(maile(wywolania2)).toHaveLength(0);
  });

  it("brak tabeli stanu nie wywraca crona i niczego nie wysyła", async () => {
    const db = bazaD1();
    db.surowa.exec("DROP TABLE kontrola_origin");
    const wywolania = atrapaFetch();
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(kontrolaOriginu(srodowisko(db), T0, nieDziala)).resolves.toBeUndefined();
    expect(maile(wywolania)).toHaveLength(0);
  });
});
