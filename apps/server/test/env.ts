// テストのときだけ使う接続先。.env.local より先に process.env に入るので、こちらが優先される
// （process.loadEnvFile は、すでにある値を上書きしない）。
// 既定は compose.yaml の MariaDB（3307）と MinIO（9100）。違う場所で動かすときは TEST_* で上書きする
const e = process.env;

export const testEnv = {
  NODE_ENV: "test",
  // 空にして、X-Forwarded-User を付けないリクエストを 401 にする
  DEV_USER: "",
  DATABASE_URL: e.TEST_DATABASE_URL ?? "mysql://trapdeck:trapdeck@localhost:3307/trapdeck_test",
  S3_ENDPOINT: e.TEST_S3_ENDPOINT ?? "http://localhost:9100",
  S3_BUCKET: e.TEST_S3_BUCKET ?? "trapdeck-test",
  S3_ACCESS_KEY_ID: e.TEST_S3_ACCESS_KEY_ID ?? "trapdeck",
  S3_SECRET_ACCESS_KEY: e.TEST_S3_SECRET_ACCESS_KEY ?? "trapdeck",
  S3_REGION: "us-east-1",
};

// テスト用 DB を作り直すための管理者の接続先（compose.yaml の MARIADB_ROOT_PASSWORD）
export const testDbRootUrl = e.TEST_DB_ROOT_URL ?? "mysql://root:root@localhost:3307/mysql";
