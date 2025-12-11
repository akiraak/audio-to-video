const { spawn } = require('child_process');
const fs = require('fs');
const { program } = require('commander');

/**
 * コマンドを実行してログを表示するヘルパー関数
 */
function runCommand(commandStr) {
    return new Promise((resolve, reject) => {
        console.log(`[RUN] ${commandStr}`);
        
        // shell: true で実行することで、コマンド文字列をそのまま渡せます
        const proc = spawn(commandStr, { shell: true, stdio: 'inherit' });

        proc.on('close', (code) => {
            if (code === 0) resolve();
            else reject(new Error(`Command failed with exit code ${code}`));
        });
        
        proc.on('error', (err) => reject(err));
    });
}

/**
 * メイン処理: 画像と音声を合成して動画を作成
 */
async function createVideo(options) {
    const { image, audio, output } = options;

    try {
        // 1. 入力ファイルの存在確認
        if (!fs.existsSync(image)) {
            throw new Error(`画像ファイルが見つかりません: ${image}`);
        }
        if (!fs.existsSync(audio)) {
            throw new Error(`音声ファイルが見つかりません: ${audio}`);
        }

        console.log(`\n🎥 動画生成プロセス開始`);
        console.log(`   画像: ${image}`);
        console.log(`   音声: ${audio}`);
        console.log(`   出力: ${output}`);

        // 2. FFmpegコマンドの構築
        // -y: 上書き許可
        // -loop 1: 画像をループさせる
        // -tune stillimage: 静止画動画用の最適化
        // -preset ultrafast: エンコード速度最優先
        // -r 5: フレームレートを5fpsに下げる（静止画なのでこれで十分かつ処理が軽い）
        // -shortest: 音声が終わったら動画も終わる
        
        const ffmpegCmd = `ffmpeg -y -loop 1 -i "${image}" -i "${audio}" \
            -c:v libx264 -tune stillimage -preset ultrafast \
            -r 5 \
            -c:a aac -b:a 192k \
            -pix_fmt yuv420p \
            -shortest \
            "${output}"`;

        // 3. 実行
        await runCommand(ffmpegCmd);

        console.log(`\n✅ 動画生成完了: ${output}\n`);

    } catch (error) {
        console.error(`\n❌ エラー: ${error.message}\n`);
        process.exit(1);
    }
}

// === CLI設定 ===
program
  .name('audio-to-video')
  .description('画像ファイルと音声ファイルを結合してMP4動画を作成するツール')
  .requiredOption('-i, --image <path>', '入力画像ファイルのパス (png/jpg)')
  .requiredOption('-a, --audio <path>', '入力音声ファイルのパス (mp3/wav/m4a)')
  .option('-o, --output <path>', '出力動画ファイル名', 'output.mp4');

program.parse(process.argv);
const opts = program.opts();

// 実行
createVideo(opts);