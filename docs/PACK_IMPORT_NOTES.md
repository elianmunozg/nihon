# KHS pack inspection

Initially inspected read-only on 2026-11-07 using music-metadata 12.3.5. That snapshot contained exactly six MP3 files and no music or wallpaper subfolders. All six durations are below the three-second SFX-candidate threshold. No source files were changed.

| Filename                 | Extension | Bytes | Duration (seconds) | Classification |
| ------------------------ | --------- | ----: | -----------------: | -------------- |
| `Voicy_ Item Get.mp3`    | `.mp3`    | 26782 |           1.567347 | SFX            |
| `Voicy_Cancel.mp3`       | `.mp3`    | 27618 |           1.619592 | SFX            |
| `Voicy_Cursor Move.mp3`  | `.mp3`    | 25946 |           1.515102 | SFX            |
| `Voicy_Error Select.mp3` | `.mp3`    | 20095 |           1.149388 | SFX            |
| `Voicy_Save_Load.mp3`    | `.mp3`    | 37231 |           2.220408 | SFX            |
| `Voicy_Select.mp3`       | `.mp3`    | 28454 |           1.671837 | SFX            |

The default KHS preset maps Error Select before Select. Cursor Move serves cursor movement and tab switching; Select serves confirm and menu opening; Cancel serves cancel and menu closing; Item Get serves add-to-library, success and updates-found; Save Load serves download and chapter completion. Page turn remains unassigned and silent unless the user enables its quiet cursor-reuse option. No files are expected to remain unmapped. Empty music and wallpaper sections are valid.

Only filenames and technical metadata are recorded here. Personal media is copied into the private application packs directory by the importer, never moved, edited, embedded in source, or committed. Re-import preserves existing SFX assignments and discovers later music/wall additions.

## Later import snapshot

A later read-only inspection on the same date also found the following image. It is copied only into the private user-data pack and assigned to the global wallpaper slot. No image content is reproduced in this document or the repository.

| Filename                                                 | Extension |  Bytes | Duration       | Classification   |
| -------------------------------------------------------- | --------- | -----: | -------------- | ---------------- |
| `8941343-game-balance-in-kingdom-hearts-ii-89351553.jpg` | `.jpg`    | 556708 | Not applicable | Global wallpaper |

The resulting personal import contains seven mapped files, no unmapped files, no conflicts, and no music. The six original SFX mappings remain unchanged. Empty music remains valid and BGM stays silent.
