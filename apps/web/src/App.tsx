import { client } from "api";
import { useEffect, useState } from "react";

export default function App() {
  const [message, setMessage] = useState("読み込み中…");

  useEffect(() => {
    void client.GET("/me").then(({ data, error }) => {
      if (data) setMessage(`ログイン中: ${data.user.username}`);
      else setMessage(`エラー: ${error.code} / ${error.message}`);
    });
  }, []);

  return <p>{message}</p>;
}
