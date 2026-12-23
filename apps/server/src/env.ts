import type { UploadedFile } from "./lib/upload.ts";

export type Env = {
  Variables: {
    username: string;
    /** POST /slides で、streamUpload が一時ファイルに書き出した PDF */
    upload?: UploadedFile;
  };
};
