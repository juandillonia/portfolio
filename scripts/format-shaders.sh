#!/bin/sh
# Da formato a los shaders (tabs de 4, 80 columnas) con clang-format.
find src -name '*.glsl' | while read -r file; do
	clang-format --style=file --assume-filename=shader.cpp -i "$file"
done
