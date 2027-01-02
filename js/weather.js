/* The weather box in the banner: it reads "Bland, Virginia", but the weather is that of Bastian (37.1537, -81.1512), the town closest to the
   resort (Shafeeq, 2027-01-02). In Fahrenheit and miles per hour, straight from the US National Weather Service (api.weather.gov): free for
   any use, no key. Temperature, wind and sky are what the weather station nearest to Bastian last measured, which comes closest to what
   Google shows; the chance of rain, and anything the station leaves out, is the forecast for Bastian for the current hour. The box shows only once there is real weather to show. */
(() => {
  const box = document.querySelector('.weather');
  if (!box) return;
  const SPOT = [37.1537, -81.1512], HALF_HOUR = 18e5, WEEK = 6048e5;

  /* The icons of Shafeeq's two Shutterstock sets (2681786423: sun and moon; 2832782733: all others) */
  const icons = {
    'clear-day': 'M36.9 23.4C36.9 30.2 31.3 35.8 24.4 35.8C17.6 35.8 12 30.2 12 23.4C12 16.5 17.6 10.9 24.4 10.9C31.3 10.9 36.9 16.5 36.9 23.4M24.5 1.4L24.5 5.5M24.5 46.6L24.5 42.5M46.6 24.5L42.5 24.5M1.4 24.5L5.5 24.5M40 40L37.1 37.2M8 8.1L10.9 10.9M8 40L10.9 37.2M40 8.1L37.1 10.9',
    'clear-night': 'M10.8 20.1C10.8 16.4 11.2 14.1 12.6 12.6C14.1 11.2 16.4 10.8 20.1 10.8C16.4 10.8 14.1 10.3 12.6 8.9C11.2 7.5 10.8 5.2 10.8 1.4C10.8 5.2 10.3 7.5 8.9 8.9C7.5 10.3 5.2 10.8 1.4 10.8C5.2 10.8 7.5 11.2 8.9 12.6C10.3 14.1 10.8 16.4 10.8 20.1M23.2 9.2C23.2 7.7 23.4 6.7 24 6.1C24.6 5.5 25.6 5.3 27.1 5.3C25.6 5.3 24.6 5.2 24 4.6C23.4 4 23.2 3 23.2 1.4C23.2 3 23 4 22.4 4.6C21.8 5.2 20.9 5.3 19.3 5.3C20.9 5.3 21.8 5.5 22.4 6.1C23 6.7 23.2 7.7 23.2 9.2M18.6 31C18.6 28.5 18.8 27 19.8 26C20.8 25.1 22.3 24.8 24.8 24.8C22.3 24.8 20.8 24.5 19.8 23.5C18.8 22.6 18.6 21 18.6 18.6C18.6 21 18.3 22.6 17.3 23.5C16.4 24.5 14.8 24.8 12.3 24.8C14.8 24.8 16.4 25.1 17.3 26C18.3 27 18.6 28.5 18.6 31M33.9 6.3C35 8.9 35.7 11.7 35.7 14.7C35.7 26.3 26.3 35.7 14.7 35.7C11.7 35.7 8.9 35 6.3 33.9C9.5 41.4 16.9 46.6 25.6 46.6C37.2 46.6 46.6 37.2 46.6 25.6C46.6 16.9 41.4 9.5 33.9 6.3',
    'partly-day': 'M12.5 26.5C10.4 24.9 9.2 22.7 9 20.1C8.7 14.9 12.8 10.5 18.1 10.5C18.6 10.4 19.1 10.5 19.7 10.6C23.4 11.3 26.5 14.6 26.9 18.3M28.3 13.2L31.7 11.3M28.3 13.2L31.7 11.3M23.6 8.8L25.7 5.4M17.5 7.1L17.6 3.2M11.5 8.8L9.3 5.5M6.8 13.4L3.5 11.4M5.1 19.5L1.2 19.6M6.9 25.6L3.7 27.7M38 44.8C43.2 44.6 46.8 40.5 46.2 35.4C45.5 29.2 39.5 27.2 35.6 28.4C35.3 28.5 35.2 28.5 35 28.1C33.5 22.8 27.9 19.6 22.5 20.9C17.7 22.1 14.3 26.6 14.4 31.4C13.9 31.3 12.8 31.2 12.4 31.2C9.1 31.7 6.9 33.8 6.4 37.1C6 40.4 7.9 44.1 12.2 44.7C12.6 44.7 13.3 44.8 16.7 44.8L38 44.8',
    'partly-night': 'M46.6 31.8C46.4 31.5 46.4 31.1 46.3 30.8C45.4 27.3 42.6 24.8 39 24.4C38.7 24.3 38.6 24.2 38.6 23.9C38.8 19 35.4 14.9 30.6 14.2C26.3 13.6 22 16.2 20.5 20.4C20.4 20.7 20.3 20.7 20 20.6C17.4 19.5 14.9 19.8 12.7 21.5C11.1 22.7 10.2 24.2 10 26C9.9 26.7 9.9 27.4 10 28.1C10 28.5 10 28.6 9.6 28.6C6 28.8 3.4 31.7 3.4 35.3C3.5 38.7 6.4 41.5 9.9 41.5C19.2 41.5 28.6 41.5 37.9 41.5C42.2 41.5 45.7 38.5 46.5 34.3C46.5 34.2 46.4 34.1 46.6 34C46.6 33.9 46.6 33.8 46.6 33.7C46.5 33.5 46.5 33.3 46.6 33.1C46.6 32.7 46.6 32.3 46.6 31.8M10 25.7C7.4 25.9 4.9 25 2.9 23C2.3 22.4 1.8 21.8 1.4 21.1C4.6 23.4 8.9 23.1 11.7 20.3C14.8 17.2 14.8 12.1 11.7 9C10.7 8 9.4 7.3 8 6.9C10.9 6.5 14 7.3 16.3 9.6C18.9 12.3 19.7 16.1 18.5 19.4',
    'cloudy': 'M46.1 24C46.1 32 39.6 38.5 31.6 38.5L11.9 38.5C6.4 38.5 1.9 34.1 1.9 28.6C1.9 23 6.4 18.6 11.9 18.6C14 18.6 15.9 19.2 17.5 20.3C19.1 14.1 24.8 9.5 31.6 9.5C39.6 9.5 46.1 16 46.1 24',
    'fog': 'M46.1 18.2C46.1 26.3 39.6 32.8 31.6 32.8L11.9 32.8C6.4 32.8 1.9 28.3 1.9 22.8C1.9 17.3 6.4 12.8 11.9 12.8C14 12.8 15.9 13.4 17.5 14.5C19.1 8.3 24.8 3.7 31.6 3.7C39.6 3.7 46.1 10.2 46.1 18.2M8.2 38.5L39.8 38.5M8.2 44.3L39.8 44.3',
    'rain': 'M46.1 18.6C46.1 26.6 39.6 33.2 31.6 33.2L11.9 33.2C6.3 33.2 1.9 28.7 1.9 23.2C1.9 17.6 6.3 13.2 11.9 13.2C13.9 13.2 15.9 13.8 17.5 14.9C19.1 8.7 24.8 4 31.6 4C39.6 4 46.1 10.6 46.1 18.6M10.9 37.9L8.6 44M19 37.9L16.7 44M27.1 37.9L24.8 44M35.2 37.9L32.9 44',
    'sleet': 'M46.1 18.3C46.1 26.4 39.6 32.9 31.6 32.9L11.9 32.9C6.4 32.9 1.9 28.4 1.9 22.9C1.9 17.4 6.4 12.9 11.9 12.9C14 12.9 15.9 13.5 17.5 14.6C19.1 8.4 24.8 3.8 31.6 3.8C39.6 3.8 46.1 10.3 46.1 18.3M8.4 37.8C8.4 38 8.2 38.2 7.9 38.2C7.7 38.2 7.5 38 7.5 37.8C7.5 37.5 7.7 37.3 7.9 37.3C8.2 37.3 8.4 37.5 8.4 37.8M16 37.8C16 38 15.8 38.2 15.5 38.2C15.3 38.2 15.1 38 15.1 37.8C15.1 37.5 15.3 37.3 15.5 37.3C15.8 37.3 16 37.5 16 37.8M23.6 37.8C23.6 38 23.4 38.2 23.1 38.2C22.9 38.2 22.7 38 22.7 37.8C22.7 37.5 22.9 37.3 23.1 37.3C23.4 37.3 23.6 37.5 23.6 37.8M31.2 37.8C31.2 38 31 38.2 30.7 38.2C30.5 38.2 30.2 38 30.2 37.8C30.2 37.5 30.5 37.3 30.7 37.3C31 37.3 31.2 37.5 31.2 37.8M38.8 37.8C38.8 38 38.6 38.2 38.3 38.2C38.1 38.2 37.8 38 37.8 37.8C37.8 37.5 38.1 37.3 38.3 37.3C38.6 37.3 38.8 37.5 38.8 37.8M12.1 43.7C12.1 44 11.9 44.2 11.6 44.2C11.3 44.2 11.1 44 11.1 43.7C11.1 43.5 11.3 43.3 11.6 43.3C11.9 43.3 12.1 43.5 12.1 43.7M19.7 43.7C19.7 44 19.5 44.2 19.2 44.2C18.9 44.2 18.7 44 18.7 43.7C18.7 43.5 18.9 43.3 19.2 43.3C19.5 43.3 19.7 43.5 19.7 43.7M27.3 43.7C27.3 44 27.1 44.2 26.8 44.2C26.5 44.2 26.3 44 26.3 43.7C26.3 43.5 26.5 43.3 26.8 43.3C27.1 43.3 27.3 43.5 27.3 43.7M34.9 43.7C34.9 44 34.6 44.2 34.4 44.2C34.1 44.2 33.9 44 33.9 43.7C33.9 43.5 34.1 43.3 34.4 43.3C34.6 43.3 34.9 43.5 34.9 43.7M42.5 43.7C42.5 44 42.2 44.2 42 44.2C41.7 44.2 41.5 44 41.5 43.7C41.5 43.5 41.7 43.3 42 43.3C42.2 43.3 42.5 43.5 42.5 43.7',
    'snow': 'M46.1 17.9C46.1 26 39.6 32.5 31.6 32.5L11.9 32.5C6.3 32.5 1.9 28 1.9 22.5C1.9 17 6.3 12.5 11.9 12.5C13.9 12.5 15.9 13.1 17.5 14.2C19.1 8 24.8 3.4 31.6 3.4C39.6 3.4 46.1 9.9 46.1 17.9M9.9 37.5L9.9 44.6M6.8 42.9L13 39.3M13 42.9L6.8 39.3M23 37.5L23 44.6M19.9 42.9L26.1 39.3M26.1 42.9L19.9 39.3M36.1 37.5L36.1 44.6M33 42.9L39.2 39.3M39.2 42.9L33 39.3',
    'storm': 'M5.6 35.5L3.3 41.6M13.7 35.5L11.4 41.6M21.8 35.5L19.5 41.6M24.9 31.2L11.9 31.2C6.4 31.2 1.9 26.7 1.9 21.2C1.9 15.7 6.4 11.2 11.9 11.2C14 11.2 15.9 11.9 17.5 13C19.1 6.7 24.8 2.1 31.6 2.1C39.6 2.1 46.1 8.6 46.1 16.7C46.1 21.4 43.9 25.6 40.4 28.2M31.5 24.1L39.7 24.1L35.1 33L40.8 33L30 45.9L31.9 37.1L26.3 37.1L31.5 24.1',
    'wind': 'M21.7 23.7L39.5 23.7C43.2 23.7 46.1 26.6 46.1 30.3L46.1 30.7C46.1 34.4 43.2 37.3 39.5 37.3C35.9 37.3 32.9 34.4 32.9 30.7L32.9 30.5M1.9 23.7L16.7 23.7M11.8 32.1L21.5 32.1C25.2 32.1 28.1 35 28.1 38.7L28.1 39.1C28.1 42.8 25.2 45.7 21.5 45.7C17.8 45.7 14.9 42.8 14.9 39.1L14.9 38.9M1.9 32.1L6.5 32.1M11.8 15.9L31.4 15.9C35.1 15.9 38 13 38 9.3L38 8.9C38 5.2 35.1 2.3 31.4 2.3C27.7 2.3 24.8 5.2 24.8 8.9L24.8 9.1M1.9 15.9L5.6 15.9',
  };

  /* The service's words ("Slight Chance Light Snow") as an icon and a short label; nothing for words that say nothing about the sky */
  const sky = (words, day) => {
    const s = words.toLowerCase(), maybe = /chance|isolated|scattered/.test(s), has = r => r.test(s);
    if (has(/thunder|storms/)) return ['storm', maybe ? 'Storm Risk' : 'Storms'];
    if (has(/snow|flurr/) && has(/rain|shower.*rain|drizzle|sleet/)) return ['sleet', maybe ? 'Chance of Sleet' : 'Rain & Snow'];
    if (has(/freezing (rain|drizzle)|sleet|wintry|\bice\b/)) return ['sleet', maybe ? 'Chance of Sleet' : 'Sleet'];
    if (has(/snow|flurr|blizzard/)) return ['snow', maybe ? 'Chance of Snow' : has(/light|flurr/) ? 'Light Snow' : 'Snow'];
    if (has(/rain|shower|drizzle/)) return ['rain', maybe ? 'Chance of Rain' : has(/light|drizzle/) ? 'Light Rain' : 'Rain'];
    if (has(/fog|mist|haz|smoke|dust/)) return ['fog', has(/fog|mist/) ? 'Fog' : 'Haze'];
    if (has(/partly|mostly (sunny|clear)/)) return [day ? 'partly-day' : 'partly-night', has(/partly/) ? 'Partly Cloudy' : day ? 'Mostly Sunny' : 'Mostly Clear'];
    if (has(/cloud|overcast/)) return ['cloudy', has(/mostly/) ? 'Mostly Cloudy' : 'Cloudy'];
    if (has(/wind|breez|blust/)) return ['wind', 'Windy'];
    if (has(/clear|sunny|fair/)) return day ? ['clear-day', 'Sunny'] : ['clear-night', 'Clear Night'];
  };

  /* Whether the sun is up at the resort. The service calls 6 am to 6 pm "day" all year, which would show a sun in the dark in winter
     and a moon in the light in summer. (The usual low-precision formula, right to about a minute.) */
  const sunUp = time => {
    const { sin, cos, asin, atan2, PI } = Math, rad = PI / 180, days = time / 864e5 - 10957.5, [lat, lon] = SPOT;
    const g = (357.529 + .98560028 * days) * rad, tilt = 23.439 * rad;
    const sun = (280.459 + .98564736 * days + 1.915 * sin(g) + .02 * sin(2 * g)) * rad;
    const high = asin(sin(tilt) * sin(sun)), hour = (280.46062 + 360.98564737 * days + lon) * rad - atan2(cos(tilt) * sin(sun), cos(sun));
    return sin(lat * rad) * sin(high) + cos(lat * rad) * cos(high) * cos(hour) > -.01454;
  };

  let known = {};
  try { known = JSON.parse(localStorage.getItem('weather')) || {}; } catch {}
  const OF = `${SPOT} measured, F`;
  if (known.of !== OF) known = { of: OF }; // the place or the way of asking has changed: forget what was kept
  const keep = () => { try { localStorage.setItem('weather', JSON.stringify(known)); } catch {} };

  const show = () => {
    const now = Date.now(), hour = known.hours?.find(h => Date.parse(h.from) <= now && now < Date.parse(h.to));
    box.hidden = !hour;
    if (!hour) return;
    const seen = known.seen && now - Date.parse(known.seen.time) < 2 * 36e5 ? known.seen : {}, day = sunUp(now);
    const [icon, label] = sky(seen.words || '', day) || sky(hour.words, day) || ['cloudy', hour.words];
    const put = (name, text) => { box.querySelector(`[data-weather="${name}"]`).textContent = text; }, temp = seen.temp ?? hour.temp;
    box.querySelector('path').setAttribute('d', icons[icon]);
    put('temp', `${temp < 0 ? '\u2212' : ''}${Math.abs(temp)}\u00b0F`);
    put('sky', label);
    put('wind', `${seen.wind ?? hour.wind} mph`);
    put('rain', `${hour.rain}%`);
  };

  const get = async (url, part = all => all.properties) => {
    const answer = await fetch(url);
    if (!answer.ok) throw new Error(answer.status);
    return part(await answer.json());
  };
  /* A measured value, or nothing when the station left it out */
  const measured = (v, turn) => typeof v?.value === 'number' ? Math.round(turn(v.value)) : undefined;
  const load = async () => {
    /* Which square of the service's map Bastian is in, and its nearest station: asked once a week, they hardly ever change. */
    if (!known.grid || Date.now() - known.found > WEEK) {
      const spot = await get(`https://api.weather.gov/points/${SPOT}`);
      known.station = (await get(`${spot.observationStations}?limit=1`, all => all.features[0].properties)).stationIdentifier;
      known.grid = spot.forecastHourly;
      known.found = Date.now();
    }
    const [{ periods }, now] = await Promise.all([
      get(`${known.grid}?units=us`).catch(e => { delete known.grid; throw e; }),
      get(`https://api.weather.gov/stations/${known.station}/observations/latest`).catch(() => null),
    ]);
    known.hours = periods.slice(0, 12).map(p => {
      const wind = Math.max(...(String(p.windSpeed).match(/[\d.]+/g) || [0]).map(Number));
      return { from: p.startTime, to: p.endTime, words: p.shortForecast || '', rain: p.probabilityOfPrecipitation?.value ?? 0, temp: Math.round(p.temperature), wind: Math.round(wind) };
    });
    if (now) known.seen = { time: now.timestamp, words: now.textDescription, temp: measured(now.temperature, c => c * 1.8 + 32), wind: measured(now.windSpeed, k => k / 1.609) };
    known.at = Date.now();
    keep();
  };

  /* First what this browser already knows, then the news; again every half hour while the page is open. The service sometimes
     stumbles, so it is asked a second time. */
  const refresh = async () => {
    show();
    if (known.at && Date.now() - known.at < HALF_HOUR) return;
    try { await load().catch(() => new Promise(r => setTimeout(r, 4000)).then(load)); } catch {}
    show();
  };
  refresh();
  setInterval(() => { if (!document.hidden) refresh(); }, HALF_HOUR / 3);
})();
