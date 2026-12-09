# usage: bash viz.sh <save.json> <tag> <days> [every] [rooms]
node run.js "$2" "$3" "{\"mk\":1,\"load\":\"$1\",\"viz\":{\"every\":${4:-2},\"rooms\":${5:-[\"mk\",\"nail\"]}}}" g.html
