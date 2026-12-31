# «ЦЕНА ЖИЗНИ» — Android debug build

Приложение использует Capacitor и упаковывает локальную production-сборку Vite из `dist/public`. Android-клиент не загружает публичный сайт и не требует API-ключа.

## GitHub Actions

1. Отправьте репозиторий с `.github/workflows/price-of-life-android.yml` в ваш GitHub-репозиторий.
2. Откройте вкладку **Actions** и выберите **ЦЕНА ЖИЗНИ debug APK**.
3. Нажмите **Run workflow**. Workflow вручную запускает typecheck, тесты, web build, Capacitor sync и `assembleDebug`. Secrets и ключ подписи не нужны.
4. Скачайте артефакт `price-of-life-debug-apk` из завершённого запуска. Он хранится семь дней.

## Локальная debug-сборка

Нужны Node.js 24, pnpm 10, JDK 21 и Android SDK platform/build-tools 37. Из корня репозитория:

```sh
pnpm install --frozen-lockfile
PORT=23112 BASE_PATH=/ pnpm --filter @workspace/price-of-life run android:debug
```

APK будет создан по пути:
`artifacts/last-realm/android/app/build/outputs/apk/debug/app-debug.apk`.

Локальная debug-подпись создаётся Gradle автоматически. Публичная публикация этой командой не выполняется.
