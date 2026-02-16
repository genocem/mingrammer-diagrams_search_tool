# This project was vibe coded cause i needed smth to use fast, i have a presentation due !!!
# Diagrams Icon Search 
A web-based search tool for the mingrammer/diagrams library.

## requirement
### python installed

clone the repo
cd to it's directory
run this 
```bash
python -m http.server 3000 --bind localhost
```
then you'll find it in your browser at http://localhost:3000

if there are any new icons just do this setup:

# 1. Clone diagrams repo
git clone https://github.com/mingrammer/diagrams.git

# 2. Copy folders
cp -r diagrams/diagrams ./
cp -r diagrams/resources ./

# 3. Generate index
python generate_diagrams_index.py

# 4. Export data
python export_search_data.py

# 5. Start server
python -m http.server 3000 --bind localhost

# 6. Open browser
http://localhost:3000
