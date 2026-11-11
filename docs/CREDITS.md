# Credits and asset provenance

M8 About reads a generated inventory of the 27 resolved production dependency packages and their packaged notices. `node scripts/licenses.mjs` regenerates `apps/desktop/src/main/notices/`; normal builds copy it into the main-process output. This includes i18next/react-i18next and the fflate diagnostic-ZIP implementation. The inventory also links the separate pinned Suwayomi/JRE notices below. Development tools, personal packs and user-installed extensions are outside this application-dependency inventory; M9 still owns distribution review.

## Original application assets

| Asset                                                               | Provenance                                    | Distribution                                |
| ------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------- |
| Interface geometry, stars, borders, pointers, and decorative shapes | Original CSS/SVG created for Nihon            | Included as source                          |
| Fonts                                                               | User-installed operating-system font stack    | No font files bundled or downloaded         |
| Background music                                                    | None                                          | Silence                                     |
| Sound effects                                                       | Original procedural Web Audio synthesis in M3 | Generated in memory; no audio files bundled |
| Manga covers, pages, or characters                                  | None                                          | No sample manga content bundled             |

Nihon includes no Square Enix/Disney logos, artwork, game fonts, soundtrack, sound effects, sprites, or UI textures. The command-menu treatment is original visual work inspired by a general menu interaction style.

## Software

### M6 shader upscaling

| Component                               | Pinned source                                                                                                                                                          | License / use                                                                                                                                                                                                                                                     |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Anime4K-WebGPU                          | `anime4k-webgpu` **1.0.0**, [official repository](https://github.com/Anime4KWebBoost/Anime4K-WebGPU), audited source commit `ad1ef0c010fd0d69371d0e2a340ab1bffc38d24b` | MIT; the published LICENSE.md is retained verbatim in `apps/desktop/public/licenses/Anime4K-WebGPU-MIT.txt` and copied into the renderer build. Authors: Ruijun (Daniel) Zhong, Tong Hu and Yuanqi Wang; the published notice identifies Scott Chacon and others. |
| Anime4K algorithms                      | [bloc97/Anime4K](https://github.com/bloc97/Anime4K), commit `7684e9586f8dcc738af08a1cdceb024cc184f426`                                                                 | MIT, copyright 2019 bloc97; original notice retained in `apps/desktop/public/licenses/Anime4K-MIT.txt`. No upstream demonstration images/video are included.                                                                                                      |
| WebGPU types                            | `@webgpu/types` **0.1.71**, [GPUWeb types](https://github.com/gpuweb/types)                                                                                            | BSD-3-Clause; development/type declarations, with the package notice retained by npm.                                                                                                                                                                             |
| Nihon WebGL fallback and worker adapter | Original project source                                                                                                                                                | Original bicubic/edge-sharpening shaders, bounded worker scheduling and presentation. The WebGL fallback does not copy Anime4K CNN shader weights.                                                                                                                |

The package's [published source/license](https://github.com/Anime4KWebBoost/Anime4K-WebGPU/blob/ad1ef0c010fd0d69371d0e2a340ab1bffc38d24b/LICENSE.md), npm metadata, declarations and actual compiled module were checked before use. Maintenance review found the non-archived browser package's latest code commit on 2024-06-07 and upstream Anime4K's on 2024-04-25; neither is represented as actively releasing in 2026. Nihon pins the audited release, owns the tested adapter/fallback and does not load demo assets or arbitrary remote shaders. See DECISIONS.md for this dependency adaptation. Optional external Vulkan AI upscalers/models are not included or downloaded.

The workspace depends on open-source software including Electron, React, Vite, TypeScript, Zustand, Framer Motion, ESLint, Prettier, Vitest, and Playwright. The package manifests and lockfile identify the actual installed versions. Their license notices remain governed by each dependency's own package metadata; this file is not a replacement for distribution license review.

## M1 runtime and development tools

| Component               | Provenance and version                                                                                                                                                             | License / notices                                                                                                                           | Changes                                             |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| Suwayomi-Server         | [Official v2.4.2366 release](https://github.com/Suwayomi/Suwayomi-Server/releases/tag/v2.4.2366), verified portable JRE archive                                                    | [Mozilla Public License 2.0 at the tag](https://github.com/Suwayomi/Suwayomi-Server/blob/v2.4.2366/LICENSE) and upstream dependency notices | Server JAR remains unmodified                       |
| Bundled Java runtime    | Zulu25.36+15-CA / OpenJDK 25.0.4+7-LTS within the official Windows archive                                                                                                         | GPLv2 with applicable Classpath/assembly exceptions and component notices; original `jre/legal` files remain in the extracted runtime       | Runtime is not patched                              |
| Nihon lifecycle adapter | Original `NihonSidecarBootstrap.java` and its Java 17 target classes                                                                                                               | Original Nihon project material                                                                                                             | Source and class hashes recorded in `compiled.json` |
| Eclipse ECJ             | [Maven Central 3.46.100 artifact metadata](https://repo.maven.apache.org/maven2/org/eclipse/jdt/ecj/3.46.100/ecj-3.46.100.pom), checksummed compiler download for adapter rebuilds | [Eclipse Public License 2.0](https://www.eclipse.org/legal/epl-2.0/); compiler is a development tool                                        | Not bundled as an application runtime dependency    |

The JRE version and license notices were inspected in the extracted official archive: `release`, `legal/java.base/LICENSE`, `ADDITIONAL_LICENSE_INFO`, and `ASSEMBLY_EXCEPTION`. Its other `legal` component files are retained, too. M9 packaging must retain these upstream notices alongside the distributed runtime.

The GraphQL schema snapshot and generated TypeScript describe the running pinned Suwayomi API. They were generated from live introspection; no upstream implementation was copied into Nihon's extension runtime. GraphQL Code Generator, urql, GraphQL, and archive libraries keep their own package notices in installed dependencies. The lockfile records exact versions.

## Adding third-party assets

User-supplied KHS sounds and wallpapers are personal pack content outside the source tree. They are not redistributed, committed, embedded in code, or copied into test fixtures. Tests generate original sine-wave PCM and a tiny programmatic wallpaper. The importer records filenames/technical metadata only in its inspection notes. Default music remains silent.

Before including any asset, record its title, author, direct source, license identifier and link, required attribution, and any modifications. Verify that the license permits the intended distribution. If music licensing is uncertain, retain silence and use original procedural SFX. User-supplied audio packs are not redistributed with Nihon.
