// 位置情報からその日の天気を取る（Open-Meteo）。
const WMO = c => c === 0 ? '快晴' : c === 1 ? '晴れ' : c === 2 ? '晴れ時々曇り' : c === 3 ? '曇り'
  : c <= 48 ? '霧' : c <= 57 ? '霧雨' : c <= 67 ? '雨' : c <= 77 ? '雪' : c <= 82 ? 'にわか雨' : c <= 86 ? 'にわか雪' : '雷雨';
export async function weather(d) {
  if (!navigator.geolocation) throw new Error('この端末では位置情報が使えません');
  const pos = await new Promise((ok, ng) => navigator.geolocation.getCurrentPosition(ok, () => ng(new Error('位置情報を許可すると取得できます')), { timeout: 15000, maximumAge: 600000 }));
  const la = pos.coords.latitude.toFixed(2), lo = pos.coords.longitude.toFixed(2);
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&start_date=${d}&end_date=${d}`);
    if (!r.ok) throw 0;
    const y = (await r.json()).daily, r1 = v => v == null ? null : Math.round(v * 10) / 10;
    if (y?.weather_code?.[0] == null) throw 0;
    return { label: WMO(Number(y.weather_code[0])), max: r1(y.temperature_2m_max?.[0]), min: r1(y.temperature_2m_min?.[0]), at: Date.now() };
  } catch { throw new Error('取得できませんでした。電波を確かめてもう一度'); }
}
