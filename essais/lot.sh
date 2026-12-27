#!/bin/sh
# Plusieurs parties du robot en parallèle : sh essais/lot.sh 34 "calme normal normal dur"
cd "$(dirname "$0")/.."; T=$(mktemp -d); i=0
for m in ${2:-calme normal normal dur}; do i=$((i+1)); (timeout 55 node essais/robot.js $m $1 > $T/$i.txt) & done; wait
for f in $T/*; do echo "--"; awk '/recettes/ && NR%4==1' $f | cut -c1-90; tail -1 $f; done; rm -r $T
