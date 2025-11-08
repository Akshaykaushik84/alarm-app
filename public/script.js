if (!localStorage.getItem("userId")) {
  localStorage.setItem("userId", crypto.randomUUID());
}
const userId = localStorage.getItem("userId");

const alarmForm = document.getElementById('alarmForm');
const submitAlarm = document.getElementById('submitAlarm');
const alarmTimeInput = document.getElementById('alarmTime');
const alarmLabelInput = document.getElementById('alarmLabel');
const alarmsList = document.getElementById('alarmsList');

let activeAlarms = [];

submitAlarm.addEventListener('click', async (e) => {
  e.preventDefault();

  const time = alarmTimeInput.value;
  const label = alarmLabelInput.value.trim();
  if (!time) return alert("Please select a time");

  // Same time check
  if (activeAlarms.some(a => a.time === time)) {
    alert("You already have an alarm set for this time");
    return;
  }

  const [hour, minute] = time.split(':').map(Number);
  let now = new Date();
  let target = new Date(now);
  target.setHours(hour, minute, 0, 0);
  if (target < now) target.setDate(target.getDate() + 1);

  const alarm = {
    userId,
    id: target.getTime(),
    time,
    label,
    targetTimestamp: target.getTime()
  };

  await fetch('/set-alarm', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(alarm)
  });

  alarmTimeInput.value = "";
  alarmLabelInput.value = "";
  fetchAlarms();
});


async function fetchAlarms() {
  const res = await fetch(`/get-alarms?userId=${userId}`);
  const data = await res.json();

  activeAlarms = data.map(a => {
    const [hour, minute] = a.time.split(':').map(Number);
    const now = new Date();
    const target = new Date();
    target.setHours(hour, minute, 0, 0);
    if (target < now) target.setDate(target.getDate() + 1);
    return { ...a, targetTimestamp: target.getTime() };
  });

  renderAlarms();
}

function renderAlarms() {
  alarmsList.innerHTML = "";
  activeAlarms.forEach(alarm => {
    const li = document.createElement('li');
    li.className = "alarm-card";

    const label = document.createElement('div');
    label.className = "alarm-label";
    label.textContent = alarm.label || "No Label";

    const time = document.createElement('div');
    time.className = "alarm-time";
    time.textContent = `${alarm.time}`;

    const countdown = document.createElement('div');
    countdown.className = "ringing-time";
    countdown.id = `countdown-${alarm.id}`;

    li.appendChild(label);
    li.appendChild(time);
    li.appendChild(countdown);
    alarmsList.appendChild(li);
  });
}



function loop() {
  const now = Date.now();
  activeAlarms = activeAlarms.filter(alarm => {
    const diff = alarm.targetTimestamp - now;

    if (diff <= 0) {
      Swal.fire({
        icon: 'success',
        title: '⏰ Alarm!',
        text: alarm.label || alarm.time,
        timer: 3000,
        showConfirmButton: false
      });
setTimeout(() => {
 window.location.reload();
}, 3000);


      fetch('/remove-alarm', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ userId, id: alarm.id })
});

      return false;
    } else {
    const hrs = Math.floor(diff / (1000 * 60 * 60));
const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
const secs = Math.floor((diff % (1000 * 60)) / 1000);

const countdown = document.getElementById(`countdown-${alarm.id}`);
if (countdown) {
  countdown.textContent = `Rings in ${hrs} hr ${mins} min ${secs} sec`;
}

      return true;
    }
  });

  requestAnimationFrame(loop);
}

fetchAlarms();
loop();

function updateCurrentTime() {
  const now = new Date();
  const hrs = String(now.getHours()).padStart(2, '0');
  const mins = String(now.getMinutes()).padStart(2, '0');
  const secs = String(now.getSeconds()).padStart(2, '0');

  const timeDisplay = document.getElementById('current-time');
  if (timeDisplay) {
    timeDisplay.textContent = `${hrs}:${mins}:${secs}`;
  }
}

setInterval(updateCurrentTime, 1000);
