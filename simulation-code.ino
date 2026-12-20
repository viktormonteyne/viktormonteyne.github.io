#include <Arduino.h>
#include <math.h>
#include <string.h>

// ================== TELEMETRY ==================
struct Telemetry {
  float latitude;
  float longitude;
  float altitude;

  float pitch, roll, yaw;
  float accX, accY, accZ;

  float temperature, pressure, humidity, gasResistance;
  float iaq, eCO2, bVOCe;

  float canReleased;
  float wheelsOut;
  float parachuteReleased;
};

Telemetry packet;

// ================== CRC ==================
uint16_t crc16_ccitt(const uint8_t* pData, int length) {
  uint16_t wCrc = 0xFFFF;
  while (length--) {
    wCrc ^= (uint16_t)(*pData++) << 8;
    for (uint8_t i = 0; i < 8; i++) {
      wCrc = (wCrc & 0x8000) ? (wCrc << 1) ^ 0x1021 : (wCrc << 1);
    }
  }
  return wCrc & 0xFFFF;
}

// ================== SEND ==================
void sendPacket(const Telemetry& p) {
  const uint8_t* data = (const uint8_t*)&p;
  const int dataSize = (int)sizeof(Telemetry);

  Serial.write(0xAA);
  Serial.write(data, dataSize);

  uint16_t crc = crc16_ccitt(data, dataSize);
  Serial.write((uint8_t)(crc & 0xFF));
  Serial.write((uint8_t)((crc >> 8) & 0xFF));
}

void setup() {
  Serial.begin(115200);
  while (!Serial) {}

  memset(&packet, 0, sizeof(packet));
}

// ================== SIM ==================
enum Phase { ASCENT=1, DESCENT=2, LANDED=3, DRIVE_HOME=4, DONE=5 };

void loop() {
  // ----- persistent sim state -----
  static bool init = false;
  static Phase phase = ASCENT;

  static float originLat = 51.5074f;   // default (London-ish)
  static float originLon = -0.1278f;

  static float x = 0.0f;   // meters East
  static float y = 0.0f;   // meters North
  static float z = 0.0f;   // meters altitude

  static float t = 0.0f;   // time within current phase
  static bool parachuteDeployed = false;
  static bool wheelsDeployed = false;

  static uint32_t lastMs = 0;

  uint32_t ms = millis();
  if (lastMs == 0) lastMs = ms;
  float dt = (ms - lastMs) / 1000.0f;
  lastMs = ms;

  if (dt < 0) dt = 0;
  if (dt > 0.25f) dt = 0.25f;

  if (!init) {
    packet.latitude = originLat;
    packet.longitude = originLon;

    phase = ASCENT;   // start immediately here
    t = 0.0f;
    x = y = z = 0.0f;
    parachuteDeployed = false;
    wheelsDeployed = false;

    init = true;
  }

  switch (phase) {

    case ASCENT: {
      const float ascentRate = 25.0f; // m/s
      z += ascentRate * dt;
      if (z > 1000.0f) z = 1000.0f;

      packet.pitch = 0.0f;
      packet.roll  = 0.0f;
      packet.yaw  += 20.0f * dt;

      packet.accX = 0.0f;
      packet.accY = 0.0f;
      packet.accZ = 12.0f;

      if (z >= 1000.0f) {
        parachuteDeployed = true;
        phase = DESCENT;
        t = 0.0f;
      }
    } break;

    case DESCENT: {
      const float descentRate = 6.5f;
      z -= descentRate * dt;
      if (z < 0.0f) z = 0.0f;

      const float targetX = 400.0f;
      const float targetY = 300.0f;

      float k = 0.6f;
      float omega = 1.2f;

      float radius = 80.0f * expf(-0.18f * t);
      float ang = omega * t;

      float vx = k * (targetX - x) + (-sinf(ang) * radius);
      float vy = k * (targetY - y) + ( cosf(ang) * radius);

      x += vx * dt;
      y += vy * dt;

      packet.roll  = 90.0f;
      packet.pitch = 0.0f;
      packet.yaw  += (omega * RAD_TO_DEG) * dt;

      packet.accX = 0.0f;
      packet.accY = 0.0f;
      packet.accZ = -1.0f;

      parachuteDeployed = true;

      t += dt;

      if (z <= 0.0f) {
        phase = LANDED;
        t = 0.0f;
      }
    } break;

    case LANDED: {
      packet.roll = 90.0f;
      packet.pitch = 0.0f;
      packet.yaw += 10.0f * dt;

      packet.accX = packet.accY = packet.accZ = 0.0f;

      t += dt;
      if (t >= 2.0f) {
        wheelsDeployed = true;
        phase = DRIVE_HOME;
        t = 0.0f;
      }
    } break;

    case DRIVE_HOME: {
      float dx = -x;
      float dy = -y;
      float dist = sqrtf(dx * dx + dy * dy);

      const float speed = 0.8f;

      if (dist < 1.0f) {
        x = 0.0f;
        y = 0.0f;
        phase = DONE;
      } else {
        float vx = speed * dx / (dist + 1e-6f);
        float vy = speed * dy / (dist + 1e-6f);
        x += vx * dt;
        y += vy * dt;

        packet.yaw = atan2f(vy, vx) * RAD_TO_DEG;
      }

      packet.roll = 90.0f;
      packet.pitch = 0.0f;
      packet.accX = 0.0f;
      packet.accY = 0.0f;
      packet.accZ = 0.0f;
    } break;

    case DONE: {
      packet.roll = 90.0f;
      packet.pitch = 0.0f;
      packet.accX = packet.accY = packet.accZ = 0.0f;
    } break;
  }

  // ----- environment -----
  float P0 = 1013.25f;
  float T0 = 15.0f;

  packet.temperature   = T0 - 0.0065f * z;
  packet.pressure      = P0 * expf(-z / 8434.0f);
  packet.humidity      = 50.0f;
  packet.gasResistance = 10000.0f;
  packet.iaq           = 50.0f;
  packet.eCO2          = 400.0f;
  packet.bVOCe         = 0.5f;

  // ----- convert meters to GPS -----
  const float metersPerDegLat = 111320.0f;
  const float metersPerDegLon = metersPerDegLat * cosf(originLat * DEG_TO_RAD);

  packet.latitude  = originLat + (y / metersPerDegLat);
  packet.longitude = originLon + (x / metersPerDegLon);
  packet.altitude  = z;

  // ----- flags -----
  packet.parachuteReleased = parachuteDeployed ? 1.0f : 0.0f;
  packet.wheelsOut         = wheelsDeployed ? 1.0f : 0.0f;
  packet.canReleased       = parachuteDeployed ? 1.0f : 0.0f;

  // ----- send at 10Hz -----
  sendPacket(packet);
  delay(100);
}