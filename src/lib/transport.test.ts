import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  hitungTransport,
  jarakHaversineKm,
  TARIF_PER_KM_BAWAAN,
  TARIF_PER_KM_MAKS,
} from "./transport";

// Monas dan Bundaran HI, Jakarta: jarak garis lurus sekitar 2,1 km.
const monas = { lat: -6.1754, lng: 106.8272 };
const bundaranHI = { lat: -6.1949, lng: 106.823 };

describe("jarakHaversineKm", () => {
  it("nol untuk titik yang sama", () => {
    assert.equal(jarakHaversineKm(monas, monas), 0);
  });

  it("simetris dan mendekati jarak nyata", () => {
    const pergi = jarakHaversineKm(monas, bundaranHI);
    assert.equal(pergi, jarakHaversineKm(bundaranHI, monas));
    assert.ok(pergi > 2.1 && pergi < 2.3, `jarak ${pergi}`);
  });

  it("satu derajat garis lintang sekitar 111,2 km", () => {
    const km = jarakHaversineKm({ lat: 0, lng: 0 }, { lat: 1, lng: 0 });
    assert.ok(Math.abs(km - 111.19) < 0.01, `jarak ${km}`);
  });
});

describe("hitungTransport", () => {
  it("memakai tarif bawaan Rp15.000 per km", () => {
    const r = hitungTransport(monas, bundaranHI);
    assert.equal(r.tarifPerKm, TARIF_PER_KM_BAWAAN);
    assert.equal(r.jarakKm, 2.2);
    assert.equal(r.biaya, 33000);
  });

  it("biaya selalu sama dengan jarak yang ditampilkan × tarif", () => {
    // Titik acak di sekitar Jakarta dengan beberapa tarif.
    for (let i = 0; i < 500; i++) {
      const a = { lat: -6.1 - i * 0.0007, lng: 106.8 + i * 0.0011 };
      const b = { lat: -6.3 + i * 0.0003, lng: 106.7 + i * 0.0005 };
      for (const tarif of [0, 1, 999, 12500, 15000, 17333, TARIF_PER_KM_MAKS]) {
        const r = hitungTransport(a, b, tarif);
        // Jarak yang ditampilkan selalu kelipatan 0,1 km.
        assert.equal(r.jarakKm, Math.round(r.jarakKm * 10) / 10);
        // Biaya bilangan bulat rupiah, paling jauh 0,5 dari jarak tampil × tarif.
        assert.ok(Number.isSafeInteger(r.biaya));
        assert.ok(Math.abs(r.biaya - r.jarakKm * tarif) <= 0.5);
      }
    }
  });

  it("7,3 km × Rp15.000 = Rp109.500 tanpa selisih pecahan", () => {
    // Cari pasangan titik yang jaraknya dibulatkan 7,3 km.
    const a = { lat: 0, lng: 0 };
    const b = { lat: 7.3 / 111.195, lng: 0 };
    const r = hitungTransport(a, b, 15000);
    assert.equal(r.jarakKm, 7.3);
    assert.equal(r.biaya, 109500);
  });

  it("titik yang sama: jarak dan biaya nol", () => {
    assert.deepEqual(hitungTransport(monas, monas, 15000), {
      jarakKm: 0,
      tarifPerKm: 15000,
      biaya: 0,
    });
  });

  it("menolak koordinat tidak valid", () => {
    for (const rusak of [
      { lat: Number.NaN, lng: 106 },
      { lat: -6, lng: Number.POSITIVE_INFINITY },
      { lat: 91, lng: 106 },
      { lat: -6, lng: -181 },
    ]) {
      assert.throws(() => hitungTransport(monas, rusak), RangeError);
      assert.throws(() => hitungTransport(rusak, monas), RangeError);
    }
  });

  it("menolak tarif negatif, pecahan, atau di atas batas", () => {
    for (const tarif of [-1, 1500.5, TARIF_PER_KM_MAKS + 1, Number.NaN]) {
      assert.throws(
        () => hitungTransport(monas, bundaranHI, tarif),
        RangeError,
      );
    }
  });
});
