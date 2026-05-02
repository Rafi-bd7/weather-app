class WeatherAPI {
    constructor() {
        this.geoUrl     = 'https://geocoding-api.open-meteo.com/v1/search';
        this.weatherUrl = 'https://api.open-meteo.com/v1/forecast';
    }

    async searchLocation(query) {
        try {
            const r = await fetch(`${this.geoUrl}?name=${encodeURIComponent(query)}&count=5&language=en&format=json`);
            if (!r.ok) throw new Error();
            return (await r.json()).results || [];
        } catch { return []; }
    }

    async getWeatherData(lat, lon) {
        try {
            const p = new URLSearchParams({
                latitude: lat, longitude: lon,
                current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,surface_pressure,visibility',
                hourly:  'temperature_2m,precipitation_probability,weather_code',
                daily:   'weather_code,temperature_2m_max,temperature_2m_min,uv_index_max,precipitation_sum,sunrise,sunset',
                forecast_days: 7,
                timezone: 'auto'
            });
            const r = await fetch(`${this.weatherUrl}?${p}`);
            if (!r.ok) throw new Error();
            return await r.json();
        } catch { return null; }
    }

    getWeatherInfo(code) {
        const map = {
            0:  { desc:'Clear Sky',               icon:'bx-sun',             color:'#facc15' },
            1:  { desc:'Mainly Clear',             icon:'bx-sun',             color:'#facc15' },
            2:  { desc:'Partly Cloudy',            icon:'bx-cloud',           color:'#94a3b8' },
            3:  { desc:'Overcast',                 icon:'bx-cloud',           color:'#64748b' },
            45: { desc:'Fog',                      icon:'bx-water',           color:'#94a3b8' },
            48: { desc:'Rime Fog',                 icon:'bx-water',           color:'#94a3b8' },
            51: { desc:'Light Drizzle',            icon:'bx-cloud-drizzle',   color:'#60a5fa' },
            53: { desc:'Moderate Drizzle',         icon:'bx-cloud-drizzle',   color:'#3b82f6' },
            55: { desc:'Dense Drizzle',            icon:'bx-cloud-drizzle',   color:'#2563eb' },
            61: { desc:'Slight Rain',              icon:'bx-cloud-rain',      color:'#60a5fa' },
            63: { desc:'Moderate Rain',            icon:'bx-cloud-rain',      color:'#3b82f6' },
            65: { desc:'Heavy Rain',               icon:'bx-cloud-rain',      color:'#2563eb' },
            66: { desc:'Freezing Rain',            icon:'bx-cloud-snow',      color:'#bfdbfe' },
            67: { desc:'Heavy Freezing Rain',      icon:'bx-cloud-snow',      color:'#93c5fd' },
            71: { desc:'Slight Snow',              icon:'bx-cloud-snow',      color:'#e0f2fe' },
            73: { desc:'Moderate Snow',            icon:'bx-cloud-snow',      color:'#bae6fd' },
            75: { desc:'Heavy Snow',               icon:'bx-cloud-snow',      color:'#7dd3fc' },
            77: { desc:'Snow Grains',              icon:'bx-cloud-snow',      color:'#e0f2fe' },
            80: { desc:'Slight Showers',           icon:'bx-cloud-rain',      color:'#60a5fa' },
            81: { desc:'Moderate Showers',         icon:'bx-cloud-rain',      color:'#3b82f6' },
            82: { desc:'Violent Showers',          icon:'bx-cloud-lightning', color:'#f43f5e' },
            85: { desc:'Snow Showers',             icon:'bx-cloud-snow',      color:'#bae6fd' },
            86: { desc:'Heavy Snow Showers',       icon:'bx-cloud-snow',      color:'#7dd3fc' },
            95: { desc:'Thunderstorm',             icon:'bx-cloud-lightning', color:'#f43f5e' },
            96: { desc:'Thunderstorm + Hail',      icon:'bx-cloud-lightning', color:'#f43f5e' },
            99: { desc:'Thunderstorm + Heavy Hail',icon:'bx-cloud-lightning', color:'#f43f5e' }
        };
        return map[code] || { desc:'Unknown', icon:'bx-question-mark', color:'#94a3b8' };
    }

    buildAlerts(current, daily) {
        const alerts = [];
        const t = current.temperature_2m;
        if (t >= 35)       alerts.push({ type:'a-hot',    msg:'🔥 Extreme Heat',              icon:'bxs-hot' });
        else if (t >= 30)  alerts.push({ type:'a-warning',msg:'☀️ High Heat',                 icon:'bxs-hot' });
        if (t <= 0)        alerts.push({ type:'a-cold',   msg:'❄️ Frost / Freeze',            icon:'bx-snow' });
        else if (t <= 5)   alerts.push({ type:'a-cold',   msg:'🧊 Cold Weather',              icon:'bx-wind' });
        if (current.wind_speed_10m >= 40 || current.wind_gusts_10m >= 60)
                            alerts.push({ type:'a-wind',   msg:'💨 High Wind Warning',         icon:'bx-wind' });
        if ([95,96,99].includes(current.weather_code))
                            alerts.push({ type:'a-danger', msg:'⛈️ Severe Thunderstorm',       icon:'bx-cloud-lightning' });
        if ([45,48].includes(current.weather_code))
                            alerts.push({ type:'a-warning',msg:'🌫️ Fog / Low Visibility',      icon:'bx-water' });
        if (current.precipitation >= 10 || daily?.precipitation_sum?.[0] >= 50)
                            alerts.push({ type:'a-danger', msg:'🌊 Heavy Rain / Flood Risk',   icon:'bx-cloud-rain' });
        return alerts;
    }

    buildDNA(current, daily) {
        const t   = current.temperature_2m;
        const hum = current.relative_humidity_2m;
        const w   = current.wind_speed_10m;
        const uv  = daily?.uv_index_max?.[0] ?? 0;
        const r   = daily?.precipitation_sum?.[0] ?? 0;
        const tags = [];

        if      (t >= 38) tags.push({ label:'🔥 Scorching', c:'#f97316' });
        else if (t >= 30) tags.push({ label:'☀️ Hot',       c:'#fb923c' });
        else if (t >= 22) tags.push({ label:'🌤 Warm',      c:'#facc15' });
        else if (t >= 15) tags.push({ label:'🌥 Mild',      c:'#34d399' });
        else if (t >= 5)  tags.push({ label:'🧥 Cool',      c:'#38bdf8' });
        else if (t >= 0)  tags.push({ label:'🧊 Cold',      c:'#93c5fd' });
        else              tags.push({ label:'❄️ Freezing',  c:'#bfdbfe' });

        if      (hum >= 80) tags.push({ label:'💦 Muggy',   c:'#06b6d4' });
        else if (hum >= 60) tags.push({ label:'💧 Humid',   c:'#0ea5e9' });
        else if (hum <= 30) tags.push({ label:'🌵 Dry',     c:'#d97706' });

        if      (w >= 50) tags.push({ label:'🌪 Storm',     c:'#f43f5e' });
        else if (w >= 30) tags.push({ label:'💨 Windy',     c:'#94a3b8' });
        else if (w <= 5)  tags.push({ label:'🍃 Calm',      c:'#86efac' });

        if      (uv >= 8) tags.push({ label:'🕶 Extreme UV',c:'#ef4444' });
        else if (uv >= 6) tags.push({ label:'☀️ High UV',   c:'#f97316' });
        else if (uv >= 3) tags.push({ label:'🌤 Mod UV',    c:'#eab308' });

        if      (r >= 20) tags.push({ label:'🌊 Very Wet',  c:'#3b82f6' });
        else if (r >= 5)  tags.push({ label:'🌧 Rainy',     c:'#60a5fa' });
        else if (r === 0) tags.push({ label:'🌈 Dry Day',   c:'#a78bfa' });

        return tags;
    }

    getMoonPhase(date) {
        const known = new Date(2000, 0, 6);
        const days  = (date - known) / 86400000;
        const cycle = 29.53058770576;
        const phase = ((days % cycle) + cycle) % cycle;
        const illumination = Math.round((1 - Math.cos((phase / cycle) * Math.PI * 2)) / 2 * 100);
        let name = '';
        if      (phase < 1.85)  name = 'New Moon';
        else if (phase < 7.38)  name = 'Waxing Crescent';
        else if (phase < 9.22)  name = 'First Quarter';
        else if (phase < 14.77) name = 'Waxing Gibbous';
        else if (phase < 16.61) name = 'Full Moon';
        else if (phase < 22.15) name = 'Waning Gibbous';
        else if (phase < 23.99) name = 'Last Quarter';
        else if (phase < 29.53) name = 'Waning Crescent';
        else                    name = 'New Moon';
        return { phase, illumination, name };
    }

    degToCompass(d) {
        const dirs = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
        return dirs[Math.round(d / 22.5) % 16];
    }

    comfortScore(t, hum, w, uv) {
        let s = 100;
        if (t < 5 || t > 35) s -= 30; else if (t < 10 || t > 30) s -= 15;
        if (hum > 80) s -= 20; else if (hum > 65) s -= 10;
        if (w > 40) s -= 20; else if (w > 25) s -= 10;
        if (uv >= 8) s -= 20; else if (uv >= 6) s -= 10;
        return Math.max(0, Math.min(100, Math.round(s)));
    }
}
