#!/bin/bash

mainfolder="$(dirname ""$(dirname "$0")"")";
mainfolder="$(dirname "$mainfolder")";

cd "$mainfolder" || exit

if [ "$1" == 1 ]; then

    	sed -i 's/LoadFromAssets = true/LoadFromAssets = false/' apk/app/src/main/java/com/fgl27/twitch/Constants.java;

	rm -rf apk/app/src/main/assets

	#rm -rf apk/app/src/main/assets/release
	echo -e "clean assets run"

	exit;
fi;

sed -i 's/LoadFromAssets = false/LoadFromAssets = true/' apk/app/src/main/java/com/fgl27/twitch/Constants.java;

rm -rf apk/app/src/main/assets
mkdir -p apk/app/src/main/assets/release/githubio/css
mkdir -p apk/app/src/main/assets/release/githubio/images
cp -rf app/ apk/app/src/main/assets/app
cp -rf release/githubio/css/ apk/app/src/main/assets/release/githubio/css/
cp -f release/githubio/images/favicon.png apk/app/src/main/assets/release/githubio/images/favicon.png

echo -e "Enable assets run"
