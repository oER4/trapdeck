import { useState } from "react";
import { useNavigate } from "react-router";
import { Alert, Button, Stack, TagsInput, Text, Textarea, TextInput, Title } from "@mantine/core";
import { Dropzone, PDF_MIME_TYPE } from "@mantine/dropzone";
import { useDebouncedValue } from "@mantine/hooks";
import UploadIcon from "~icons/ant-design/upload-outlined";
import { useCreateSlide } from "../features/slides/queries.ts";
import { SlideViewer } from "../features/slides/SlideViewer.tsx";
import {
  type Visibility,
  VisibilityControl,
  visibilityHint,
} from "../features/slides/VisibilityControl.tsx";
import { useTagSuggestions } from "../features/tags/queries.ts";

const MAX_SIZE = 50 * 1024 * 1024;

export function Upload() {
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [visibility, setVisibility] = useState<Visibility>("public");
  const [search, setSearch] = useState("");
  const [debouncedSearch] = useDebouncedValue(search, 200);

  const suggestions = useTagSuggestions(debouncedSearch);
  const create = useCreateSlide();
  const navigate = useNavigate();

  const onDrop = (files: File[]) => {
    const f = files[0];
    setFile(f);
    setFileError(null);
    if (!title) setTitle(f.name.replace(/\.pdf$/i, "").slice(0, 25));
  };

  const submit = () => {
    if (!file || !title.trim()) return;
    create.mutate(
      { file, title: title.trim(), description, tags, visibility },
      { onSuccess: (slide) => navigate(`/slide/${slide.id}`) },
    );
  };

  return (
    <Stack gap="lg" className="mx-auto max-w-[1080px] px-6 py-8">
      <Title order={1}>スライドのアップロード</Title>

      <Dropzone
        onDrop={onDrop}
        onReject={() => setFileError("50MB までの PDF を1つ選んでください")}
        accept={PDF_MIME_TYPE}
        maxSize={MAX_SIZE}
        maxFiles={1}
        multiple={false}
      >
        <Stack align="center" gap="xs" className="py-10 text-center">
          <UploadIcon className="size-12 text-fg-muted" />
          {file ? (
            <Text fw={700}>{file.name}</Text>
          ) : (
            <Text>ここに PDF をドラッグするか、クリックして選んでください</Text>
          )}
          <Text size="sm" className="text-fg-muted">
            PDF のみ・50MB まで
          </Text>
        </Stack>
      </Dropzone>
      {fileError && (
        <Text size="sm" className="text-danger">
          {fileError}
        </Text>
      )}

      {file && (
        <Stack gap="xs">
          <Text fw={700}>プレビュー</Text>
          <div className="bg-surface-sunken py-6">
            {/* ファイルを選び直したらページ番号などを初期化したいので、key で作り直す */}
            <SlideViewer key={`${file.name}-${file.lastModified}-${file.size}`} file={file} />
          </div>
        </Stack>
      )}

      <TextInput
        label="タイトル"
        required
        maxLength={25}
        value={title}
        onChange={(e) => setTitle(e.currentTarget.value)}
        description={`${title.length} / 25`}
      />

      <Textarea
        label="スライドの説明"
        autosize
        minRows={4}
        maxLength={4000}
        value={description}
        onChange={(e) => setDescription(e.currentTarget.value)}
      />

      <TagsInput
        label="タグの追加"
        description="Enter で確定。10 個まで"
        value={tags}
        onChange={setTags}
        searchValue={search}
        onSearchChange={setSearch}
        data={suggestions.data?.items.map((t) => t.name) ?? []}
        maxTags={10}
        clearable
      />

      <Stack gap={4}>
        <Text size="sm" fw={500}>
          公開範囲
        </Text>
        <VisibilityControl value={visibility} onChange={setVisibility} className="self-start" />
        <Text size="xs" className="text-fg-muted">
          {visibilityHint(visibility)}
        </Text>
      </Stack>

      {create.error && (
        <Alert color="danger" title="アップロードできませんでした">
          {create.error.message}
        </Alert>
      )}

      <Button
        size="lg"
        onClick={submit}
        loading={create.isPending}
        disabled={!file || !title.trim()}
        className="self-center"
      >
        アップロード
      </Button>
    </Stack>
  );
}
