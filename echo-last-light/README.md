# Эхо последнего света

Самостоятельная браузерная action-RPG на Phaser 3 с Android-оболочкой Capacitor. Код игры находится в этой папке и не заменяет существующий проект в корне репозитория.

## Быстрый запуск
- Node.js 20+
- `npm install`
- `npm run dev`
- Проверки: `npm test`
- Production web build: `npm run build`

## Android APK
Проект подготовлен для сборки Android через Capacitor 7.
- Установите Android Studio и Android SDK.
- Выполните `npm install`.
- Выполните `npx cap add android` (один раз).
- Выполните `npm run android:sync`.
- Откройте Android-проект: `npm run android:open`.
- В Android Studio соберите APK через Build > Build Bundle(s) / APK(s) > Build APK(s).

GitHub Actions workflow `.github/workflows/echo-last-light-android.yml` автоматически собирает debug APK при изменениях в этой папке или вручную через Actions > Android APK. APK будет доступен как workflow artifact после успешной сборки. Подписанный релизный APK/AAB требует отдельного keystore и секретов GitHub; их нельзя хранить в репозитории.

## Управление
- WASD / стрелки — движение
- Пробел — атака
- Shift — уклонение
- E — взаимодействие
- I — инвентарь, Q — задания, M — карта, Esc — закрыть панель
- Сенсорный экран — виртуальный D-pad и боевые кнопки

## Архитектура
- `src/main.js` — конфигурация Phaser
- `src/scenes` — меню и игровой регион
- `src/data/content.js` — контент мира, предметы, враги и задания
- `src/systems/save.js` — версионированное локальное сохранение с резервной копией
- `tests` — smoke-тесты данных и сохранений

## Текущие ограничения
Это ранняя вертикальная версия, а не завершённая RPG на десятки часов. Персонажи и декорации пока процедурно рисуются средствами Phaser; покадровые художественные спрайты, расширенные торговые/экипировочные интерфейсы, полноценная fog-of-war карта, дополнительные регионы, аудиотреки, полноценная прокачка дерева навыков и release-подпись Android ещё требуют разработки.


Android build workflow is configured to run on pushes to this feature branch.
