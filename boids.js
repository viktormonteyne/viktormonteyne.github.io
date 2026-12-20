const video = document.getElementById('simulation');
const slider = document.getElementById('speed');
const value = document.getElementById('rate');

function showSpeed() {
  const speed = video.playbackRate;
  slider.value = String(speed);
  slider.setAttribute('aria-valuetext', speed + ' times normal speed');
  value.value = speed + '×';
}

function setSpeed(speed) {
  video.playbackRate = speed;
  showSpeed();
}

slider.addEventListener('input', () => setSpeed(slider.valueAsNumber));
document.getElementById('reset-speed').addEventListener('click', () => setSpeed(1));
video.addEventListener('ratechange', showSpeed);
showSpeed();
document.querySelector('.playback').hidden = false;
