// LITTLE DAY 날씨 변화 시스템 (Weather System)
// - 일반 자동 순환 날씨: 맑음(sunny), 흐림(cloudy), 비(rainy)
// - 이야기/퀘스트 전용 안개(storyFog): setStoryFog(active, durationSec)로 서서히 켜고 끄며 세이브에 유지
// - 부드러운 전환 보간 (lerp) 및 낮과 밤 시간대·세이브 시스템 연동

export const WeatherType = {
  SUNNY: 'sunny',   // 맑음: 밝은 햇빛, 따뜻한 파스텔 조명, 선명한 시야
  CLOUDY: 'cloudy', // 흐림: 차분하고 부드러운 산란광, 파스텔 구름
  RAINY: 'rainy',   // 비: 귀여운 클레이 빗방울, 바닥 물방울 파문, 부드러운 빗소리
  FOGGY: 'foggy'    // 안개: 몽환적인 파스텔 안개, 부드러운 산란 효과
};

export const WeatherInfo = {
  [WeatherType.SUNNY]: {
    id: WeatherType.SUNNY,
    name: '맑음',
    icon: '☀️',
    color: '#ff9858',
    bgColor: '#fff2e6',
    desc: '화창하고 따뜻한 햇살이 내리쬡니다.'
  },
  [WeatherType.CLOUDY]: {
    id: WeatherType.CLOUDY,
    name: '흐림',
    icon: '☁️',
    color: '#7b879e',
    bgColor: '#eef2f7',
    desc: '포근한 구름이 드리워져 차분한 분위기입니다.'
  },
  [WeatherType.RAINY]: {
    id: WeatherType.RAINY,
    name: '비',
    icon: '🌧️',
    color: '#497ec7',
    bgColor: '#e8f0fe',
    desc: '촉촉하고 귀여운 빗방울이 토닥토닥 내립니다.'
  },
  [WeatherType.FOGGY]: {
    id: WeatherType.FOGGY,
    name: '안개',
    icon: '🌫️',
    color: '#8b709e',
    bgColor: '#f3eef8',
    desc: '은은하고 몽환적인 파스텔 안개가 감쌉니다.'
  }
};

export function createWeatherSystem(initialWeather = WeatherType.SUNNY) {
  let currentWeather = initialWeather;
  let targetWeather = initialWeather;
  let transitionAlpha = 1.0; // 0.0 ~ 1.0 (1.0 = 전환 완료)
  const transitionDuration = 4.0; // 자연스러운 전환 시간 (4초)
  let transitionTimer = transitionDuration;

  let autoCycle = true;
  const changeInterval = 150.0; // 2.5분 간격 자동 순환
  let cycleTimer = 0;

  // 이야기/퀘스트 전용 안개 상태 (랜덤 날씨와 별개로 서서히 짙어지고 걷힘)
  let storyFogActive = false;
  let storyFogAmount = 0.0; // 0.0 (없음) ~ 1.0 (완전한 안개)
  let storyFogDuration = 6.0; // 전환 소요 시간 (초)

  const changeListeners = new Set();
  const autoCycleListeners = new Set();
  const storyFogListeners = new Set();
  const tickListeners = new Set();

  function notifyChange(newWeather, prevWeather) {
    for (const cb of changeListeners) {
      try {
        cb(newWeather, prevWeather);
      } catch (e) {
        console.warn('[WeatherSystem] Listener error:', e);
      }
    }
  }

  function notifyAutoCycleChange(enabled) {
    for (const cb of autoCycleListeners) {
      try {
        cb(enabled);
      } catch (e) {
        console.warn('[WeatherSystem] AutoCycle listener error:', e);
      }
    }
  }

  function notifyStoryFogChange(active, durationSec) {
    for (const cb of storyFogListeners) {
      try {
        cb(active, durationSec);
      } catch (e) {
        console.warn('[WeatherSystem] StoryFog listener error:', e);
      }
    }
  }

  // 가중치 기반 다음 날씨 선택 (안개는 이야기 전용이므로 랜덤 목록에서 제외)
  function pickNextWeather() {
    const pool = [
      WeatherType.SUNNY,
      WeatherType.SUNNY,
      WeatherType.CLOUDY,
      WeatherType.CLOUDY,
      WeatherType.RAINY
    ];
    // 현재 날씨를 제외한 목록에서 선택
    const candidates = pool.filter((w) => w !== targetWeather);
    return candidates[Math.floor(Math.random() * candidates.length)] || WeatherType.SUNNY;
  }

  return {
    getWeather() {
      return currentWeather;
    },
    getTargetWeather() {
      return targetWeather;
    },
    getTransitionAlpha() {
      return transitionAlpha;
    },
    isTransitioning() {
      return transitionAlpha < 1.0;
    },
    isAutoCycle() {
      return autoCycle;
    },
    setAutoCycle(enabled) {
      const next = !!enabled;
      const changed = autoCycle !== next;
      autoCycle = next;
      cycleTimer = 0;
      if (changed) {
        notifyAutoCycleChange(autoCycle);
      }
    },

    // 날씨 변경 (immediate: 즉시 변경 여부)
    setWeather(newWeather, immediate = false) {
      if (!WeatherInfo[newWeather]) return;
      if (targetWeather === newWeather && transitionAlpha >= 1.0) return;

      const prev = currentWeather;
      targetWeather = newWeather;

      if (immediate) {
        currentWeather = newWeather;
        transitionAlpha = 1.0;
        transitionTimer = transitionDuration;
      } else {
        transitionAlpha = 0.0;
        transitionTimer = 0;
      }

      cycleTimer = 0;
      notifyChange(targetWeather, prev);
    },

    // 이야기/퀘스트용 안개 제어 (durationSec 초 동안 서서히 짙어지거나 걷힘)
    setStoryFog(active, durationSec = 6) {
      const next = !!active;
      const parsedDur = Number(durationSec);
      const dur = Number.isFinite(parsedDur) ? Math.max(0, parsedDur) : 6.0;
      const changed = storyFogActive !== next;

      storyFogActive = next;
      storyFogDuration = dur;

      if (dur === 0) {
        storyFogAmount = storyFogActive ? 1.0 : 0.0;
      }

      if (changed) {
        notifyStoryFogChange(storyFogActive, dur);
      }
    },

    isStoryFogActive() {
      return storyFogActive;
    },

    getStoryFogAmount() {
      return storyFogAmount;
    },

    onStoryFogChange(cb) {
      storyFogListeners.add(cb);
      return () => storyFogListeners.delete(cb);
    },

    onChange(cb) {
      changeListeners.add(cb);
      return () => changeListeners.delete(cb);
    },

    onAutoCycleChange(cb) {
      autoCycleListeners.add(cb);
      return () => autoCycleListeners.delete(cb);
    },

    onTick(cb) {
      tickListeners.add(cb);
      return () => tickListeners.delete(cb);
    },

    // 매 프레임 업데이트 (전환 보간 및 자동 순환 타이머)
    update(dt) {
      // 1. 부드러운 날씨 전환 보간
      if (transitionAlpha < 1.0) {
        transitionTimer += dt;
        transitionAlpha = Math.min(1.0, transitionTimer / transitionDuration);
        if (transitionAlpha >= 1.0) {
          const prev = currentWeather;
          currentWeather = targetWeather;
          notifyChange(currentWeather, prev);
        }
      }

      // 2. 자동 날씨 순환 (이야기 안개가 켜진 동안은 일시 정지)
      if (autoCycle && !storyFogActive) {
        cycleTimer += dt;
        if (cycleTimer >= changeInterval) {
          cycleTimer = 0;
          const next = pickNextWeather();
          this.setWeather(next, false);
        }
      }

      // 3. 이야기용 안개 서서히 보간
      const targetFog = storyFogActive ? 1.0 : 0.0;
      if (storyFogAmount !== targetFog) {
        if (storyFogDuration <= 0) {
          storyFogAmount = targetFog;
        } else {
          const step = dt / storyFogDuration;
          if (storyFogAmount < targetFog) {
            storyFogAmount = Math.min(targetFog, storyFogAmount + step);
          } else {
            storyFogAmount = Math.max(targetFog, storyFogAmount - step);
          }
          if (Math.abs(targetFog - storyFogAmount) < 1e-6) {
            storyFogAmount = targetFog;
          }
        }
      }

      // 틱 알림
      for (const cb of tickListeners) {
        try {
          cb(currentWeather, targetWeather, transitionAlpha);
        } catch (e) {}
      }
    },

    // 세이브 데이터 연동
    exportData() {
      const safeCurrent = targetWeather === WeatherType.FOGGY ? WeatherType.SUNNY : targetWeather;
      return {
        current: safeCurrent,
        autoCycle,
        storyFog: storyFogActive
      };
    },
    restore(savedData) {
      if (!savedData) return;
      const restoredStoryFog = Boolean(savedData.storyFog);
      if (savedData.current && WeatherInfo[savedData.current]) {
        // 예전 저장에 랜덤 안개(foggy)가 남아 있었다면 맑음으로 정리하고, 이야기 안개만 storyFog 값으로 유지
        const restoredWeather = savedData.current === WeatherType.FOGGY
          ? WeatherType.SUNNY
          : savedData.current;
        this.setWeather(restoredWeather, true);
      }
      if (savedData.autoCycle !== undefined) {
        autoCycle = !!savedData.autoCycle;
      }
      storyFogActive = restoredStoryFog;
      storyFogAmount = storyFogActive ? 1.0 : 0.0;
      storyFogDuration = 0;
    }
  };
}
