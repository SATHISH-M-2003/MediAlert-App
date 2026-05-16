const { withAndroidManifest } = require('@expo/config-plugins');

const withFullScreenIntent = (config) => {
    return withAndroidManifest(config, (config) => {
        const manifest = config.modResults;
        const application = manifest.manifest.application[0];
        const activities = application.activity;

        if (activities) {
            const mainActivity = activities.find(
                (activity) => activity.$['android:name'] === '.MainActivity'
            );

            if (mainActivity) {
                // Essential flags to display the activity over the lockscreen API 27+
                mainActivity.$['android:showWhenLocked'] = 'true';
                mainActivity.$['android:turnScreenOn'] = 'true';
            }
        }

        return config;
    });
};

module.exports = withFullScreenIntent;
