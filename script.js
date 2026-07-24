// --- VARIABEL GLOBAL ---
let timerInterval;
let globalLat = null;
let globalLon = null;

// Data Offline Doa
const dailyInspirations = [
    { title: "Doa Kebaikan Dunia & Akhirat", arabic: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ", translation: "\"Ya Tuhan kami, berilah kami kebaikan di dunia dan kebaikan di akhirat dan peliharalah kami dari siksa neraka.\" (QS. Al-Baqarah: 201)" },
    { title: "Doa Meminta Kemudahan", arabic: "رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي", translation: "\"Ya Tuhanku, lapangkanlah untukku dadaku, dan mudahkanlah untukku urusanku.\" (QS. Thaha: 25-26)" },
    { title: "Hadits: Senyum adalah Sedekah", arabic: "تَبَسُّمُكَ فِي وَجْهِ أَخِيكَ لَكَ صَدَقَةٌ", translation: "\"Senyummu di hadapan saudaramu adalah (bernilai) sedekah bagimu.\" (HR. Tirmidzi)" },
    { title: "Doa Ilmu Bermanfaat", arabic: "اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا", translation: "\"Ya Allah, sungguh aku memohon kepada-Mu ilmu yang bermanfaat, rezeki yang baik, dan amal yang diterima.\" (HR. Ibnu Majah)" }
];

// Pengaturan Lonceng
let bellPrefs = { imsak: false, subuh: true, terbit: false, dzuhur: true, ashar: true, maghrib: true, isya: true };

// --- INISIALISASI APLIKASI ---
function initApp() {
    if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                globalLat = position.coords.latitude;
                globalLon = position.coords.longitude;
                fetchLocationName(globalLat, globalLon);
                fetchPrayerTimesByCoords(globalLat, globalLon);
            },
            (error) => {
                console.warn("Akses lokasi ditolak. Menggunakan Jakarta.");
                document.getElementById('location-text').innerText = "Jakarta, Indonesia (Default)";
                fetchPrayerTimesByCity("Jakarta", "Indonesia");
            }
        );
    } else {
        document.getElementById('location-text').innerText = "Jakarta, Indonesia (Default)";
        fetchPrayerTimesByCity("Jakarta", "Indonesia");
    }
}

// --- FITUR GPS & OFFLINE CACHE (JADWAL) ---
async function fetchLocationName(lat, lon) {
    const cachedLocation = localStorage.getItem('sholat_location_name');
    if (cachedLocation) document.getElementById('location-text').innerText = cachedLocation;

    if (navigator.onLine) {
        try {
            const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`);
            const data = await response.json();
            const city = data.address.city || data.address.town || data.address.county || data.address.state || "Lokasi Anda";
            const country = data.address.country || "";
            const locationString = `${city}, ${country}`;
            
            document.getElementById('location-text').innerText = locationString;
            localStorage.setItem('sholat_location_name', locationString);
        } catch (error) {}
    }
}

async function fetchPrayerTimesByCoords(lat, lon) {
    const date = new Date();
    const month = date.getMonth() + 1;
    const year = date.getFullYear();
    const cacheKey = `sholat_coords_${month}_${year}`;

    const cachedData = localStorage.getItem(cacheKey);
    if (cachedData) {
        const parsedData = JSON.parse(cachedData);
        updateUI(parsedData[date.getDate() - 1]);
    }

    if (navigator.onLine) {
        try {
            const response = await fetch(`https://api.aladhan.com/v1/calendar?latitude=${lat}&longitude=${lon}&method=20&month=${month}&year=${year}`);
            const result = await response.json();
            localStorage.setItem(cacheKey, JSON.stringify(result.data));
            updateUI(result.data[date.getDate() - 1]);
        } catch (error) {}
    }
}

async function fetchPrayerTimesByCity(city, country) {
    const date = new Date();
    const month = date.getMonth() + 1;
    const year = date.getFullYear();
    const cacheKey = `sholat_${city}_${month}_${year}`;

    const cachedData = localStorage.getItem(cacheKey);
    if (cachedData) {
        const parsedData = JSON.parse(cachedData);
        updateUI(parsedData[date.getDate() - 1]);
    }

    if (navigator.onLine) {
        try {
            const response = await fetch(`https://api.aladhan.com/v1/calendarByCity?city=${city}&country=${country}&method=20&month=${month}&year=${year}`);
            const result = await response.json();
            localStorage.setItem(cacheKey, JSON.stringify(result.data));
            updateUI(result.data[date.getDate() - 1]);
        } catch (error) {}
    }
}

function updateUI(data) {
    if(!data) return;
    document.getElementById('date-masehi').innerText = data.date.readable;
    document.getElementById('date-hijriah').innerText = `${data.date.hijri.day} ${data.date.hijri.month.en} ${data.date.hijri.year} H`;

    const timings = {
        Imsak: data.timings.Imsak.split(' ')[0], Fajr: data.timings.Fajr.split(' ')[0],
        Sunrise: data.timings.Sunrise.split(' ')[0], Dhuhr: data.timings.Dhuhr.split(' ')[0],
        Asr: data.timings.Asr.split(' ')[0], Maghrib: data.timings.Maghrib.split(' ')[0],
        Isha: data.timings.Isha.split(' ')[0]
    };

    document.getElementById('time-imsak').innerText = timings.Imsak; document.getElementById('time-subuh').innerText = timings.Fajr;
    document.getElementById('time-terbit').innerText = timings.Sunrise; document.getElementById('time-dzuhur').innerText = timings.Dhuhr;
    document.getElementById('time-ashar').innerText = timings.Asr; document.getElementById('time-maghrib').innerText = timings.Maghrib;
    document.getElementById('time-isya').innerText = timings.Isha;

    startCountdown(timings);
}

// --- HITUNG MUNDUR & PEMUTAR AUDIO ---
function startCountdown(timings) {
    const schedule = [
        { id: 'item-subuh', key: 'subuh', name: 'Subuh', time: timings.Fajr },
        { id: 'item-dzuhur', key: 'dzuhur', name: 'Dzuhur', time: timings.Dhuhr },
        { id: 'item-ashar', key: 'ashar', name: 'Ashar', time: timings.Asr },
        { id: 'item-maghrib', key: 'maghrib', name: 'Maghrib', time: timings.Maghrib },
        { id: 'item-isya', key: 'isya', name: 'Isya', time: timings.Isha }
    ];

    function update() {
        const now = new Date();

        // Refresh data jam 00:00
        if (now.getHours() === 0 && now.getMinutes() === 0 && now.getSeconds() === 0) initApp();

        let nextPrayer = null;
        let isTomorrow = false;

        for (let i = 0; i < schedule.length; i++) {
            const [hours, minutes] = schedule[i].time.split(':');
            const prayerTime = new Date();
            prayerTime.setHours(hours, minutes, 0, 0);

            if (prayerTime > now) { nextPrayer = schedule[i]; break; }
        }

        if (!nextPrayer) { nextPrayer = schedule[0]; isTomorrow = true; } // Subuh esok hari

        document.querySelectorAll('.schedule-item').forEach(el => el.classList.remove('active'));
        document.getElementById(nextPrayer.id).classList.add('active');
        
        document.getElementById('next-prayer-title').innerText = isTomorrow ? "Subuh (Esok)" : nextPrayer.name;
        document.getElementById('next-prayer-subtitle').innerText = nextPrayer.name;
        document.getElementById('next-prayer-time').innerText = nextPrayer.time;

        const [pHours, pMinutes] = nextPrayer.time.split(':');
        const targetTime = new Date();
        targetTime.setHours(pHours, pMinutes, 0, 0);
        if (isTomorrow) targetTime.setDate(targetTime.getDate() + 1);

        const diff = Math.floor((targetTime - now) / 1000);
        const hoursLeft = String(Math.floor(diff / 3600)).padStart(2, '0');
        const minutesLeft = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
        const secondsLeft = String(diff % 60).padStart(2, '0');

        document.getElementById('timer').innerText = `${hoursLeft}:${minutesLeft}:${secondsLeft}`;

        // Putar Audio Adzan
        if (diff === 0) {
            if (bellPrefs[nextPrayer.key] === true) {
                const audioPlayer = document.getElementById('adzan-audio');
                if (audioPlayer) audioPlayer.play().catch(err => console.warn(err));
            }
            alert(`Waktu ${nextPrayer.name} telah tiba!`);
        }
    }

    update();
    clearInterval(timerInterval);
    timerInterval = setInterval(update, 1000);
}

// --- FITUR LONCENG (PREFERENSI) ---
function loadBellPreferences() {
    const savedPrefs = localStorage.getItem('sholat_bells');
    if (savedPrefs) bellPrefs = JSON.parse(savedPrefs);
    updateBellUI();
}

function toggleBell(prayerKey) {
    bellPrefs[prayerKey] = !bellPrefs[prayerKey];
    localStorage.setItem('sholat_bells', JSON.stringify(bellPrefs));
    updateBellUI();
}

function updateBellUI() {
    for (const [key, isOn] of Object.entries(bellPrefs)) {
        const bellElement = document.getElementById(`bell-${key}`);
        if (bellElement) {
            bellElement.innerText = isOn ? '🔔' : '🔕';
            bellElement.style.opacity = isOn ? '1' : '0.4';
        }
    }
}

// --- FITUR KOMPAS KIBLAT ---
function calculateQiblaAngle(lat, lon) {
    const meccaLat = 21.422487, meccaLon = 39.826206;
    const latRad = lat * (Math.PI / 180), lonRad = lon * (Math.PI / 180);
    const meccaLatRad = meccaLat * (Math.PI / 180), meccaLonRad = meccaLon * (Math.PI / 180);
    const dLon = meccaLonRad - lonRad;

    const y = Math.sin(dLon);
    const x = Math.cos(latRad) * Math.tan(meccaLatRad) - Math.sin(latRad) * Math.cos(dLon);
    let qiblaAngle = Math.atan2(y, x) * (180 / Math.PI);
    return (qiblaAngle + 360) % 360; 
}

function startCompass() {
    const statusText = document.getElementById('kiblat-status');
    const iosButton = document.getElementById('btn-ios-permission');

    if (!globalLat || !globalLon) {
        statusText.innerText = "Lokasi GPS belum didapatkan."; return;
    }

    const qiblaAngle = calculateQiblaAngle(globalLat, globalLon);
    statusText.innerText = `Arah Kiblat: ${Math.round(qiblaAngle)}° dari Utara. Putar HP Anda.`;

    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        iosButton.style.display = 'block';
        iosButton.onclick = function() {
            DeviceOrientationEvent.requestPermission().then(state => {
                if (state === 'granted') {
                    iosButton.style.display = 'none';
                    window.addEventListener('deviceorientation', handleOrientation);
                } else statusText.innerText = "Izin sensor ditolak.";
            }).catch(console.error);
        };
    } else {
        window.addEventListener('deviceorientationabsolute', handleOrientation, true);
        window.addEventListener('deviceorientation', handleOrientation, true);
    }

    function handleOrientation(event) {
        let compassHeading = event.webkitCompassHeading || Math.abs(event.alpha - 360);
        if (compassHeading !== null) {
            let needleRotation = qiblaAngle - compassHeading;
            document.getElementById('compass-needle').style.transform = `rotate(${needleRotation}deg)`;

            if (Math.abs(needleRotation) < 5 || Math.abs(needleRotation) > 355) {
                document.getElementById('compass-needle').style.background = 'linear-gradient(to top, transparent 50%, #fbbf24 50%)';
                statusText.innerHTML = `<strong>Anda menghadap Kiblat!</strong>`;
            } else {
                document.getElementById('compass-needle').style.background = 'linear-gradient(to top, transparent 50%, var(--primary) 50%)';
                statusText.innerText = `Arah Kiblat: ${Math.round(qiblaAngle)}° dari Utara.`;
            }
        }
    }
}

// --- FITUR DOA HARIAN ---
function generateRandomDoa() {
    const randomIndex = Math.floor(Math.random() * dailyInspirations.length);
    const data = dailyInspirations[randomIndex];
    document.getElementById('doa-title').innerText = data.title;
    document.getElementById('doa-arabic').innerText = data.arabic;
    document.getElementById('doa-translation').innerText = data.translation;
}

// --- FITUR NAVIGASI TAB (PINDAH LAYAR) ---
function switchView(view) {
    document.getElementById('beranda-view').style.display = 'none';
    document.getElementById('kiblat-view').style.display = 'none';
    document.getElementById('doa-view').style.display = 'none';

    document.getElementById('nav-beranda').classList.remove('active');
    document.getElementById('nav-kiblat').classList.remove('active');
    document.getElementById('nav-doa').classList.remove('active');

    if (view === 'beranda') {
        document.getElementById('beranda-view').style.display = 'block';
        document.getElementById('nav-beranda').classList.add('active');
    } 
    else if (view === 'kiblat') {
        document.getElementById('kiblat-view').style.display = 'flex';
        document.getElementById('nav-kiblat').classList.add('active');
        startCompass();
    } 
    else if (view === 'doa') {
        document.getElementById('doa-view').style.display = 'flex';
        document.getElementById('nav-doa').classList.add('active');
        generateRandomDoa();
    }
}

// --- JALANKAN SAAT HALAMAN DIMUAT ---
window.addEventListener('DOMContentLoaded', () => {
    loadBellPreferences();
    initApp();
    
    // Registrasi Service Worker (PWA)
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('./sw.js')
            .then(reg => console.log('PWA berhasil didaftarkan!'))
            .catch(err => console.error('PWA gagal didaftarkan:', err));
    }
});