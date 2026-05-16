const { withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const withCustomSound = (config) => {
    return withDangerousMod(config, [
        'android',
        async (config) => {
            const soundsDir = path.join(config.modRequest.projectRoot, 'assets', 'sounds');
            const rawDir = path.join(config.modRequest.platformProjectRoot, 'app', 'src', 'main', 'res', 'raw');

            try {
                if (fs.existsSync(soundsDir)) {
                    fs.mkdirSync(rawDir, { recursive: true });
                    const files = fs.readdirSync(soundsDir);

                    files.forEach(file => {
                        if (file.endsWith('.wav')) {
                            const src = path.join(soundsDir, file);
                            const dst = path.join(rawDir, file);
                            fs.copyFileSync(src, dst);
                            console.log(`Successfully copied ${file} to Android resources.`);
                        }
                    });
                } else {
                    console.warn('Warning: assets/sounds directory does not exist. Skipping custom sound copy.');
                }
            } catch (e) {
                console.error('Error copying custom sounds:', e);
            }

            return config;
        },
    ]);
};

module.exports = withCustomSound;
