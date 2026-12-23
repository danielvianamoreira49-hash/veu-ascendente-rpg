import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const androidDir = resolve(root, 'android');
const gradleCommand = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';
const shell = process.platform === 'win32';

function run(command, args, cwd = root) {
  console.log(`\n> ${command} ${args.join(' ')}`);
  const result = spawnSync(command, args, { cwd, stdio: 'inherit', shell });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

run('npm', ['run', 'build']);
run('npx', ['cap', 'sync', 'android']);
run(gradleCommand, ['assembleDebug', '--no-daemon'], androidDir);

const source = resolve(androidDir, 'app/build/outputs/apk/debug/app-debug.apk');
if (!existsSync(source)) {
  throw new Error(`APK não encontrado no caminho esperado: ${source}`);
}
const outputDir = resolve(root, 'artifacts');
mkdirSync(outputDir, { recursive: true });
const output = resolve(outputDir, 'Veu-Ascendente-v1.0.0-debug.apk');
copyFileSync(source, output);
console.log(`\nAPK gerado: ${output}`);
