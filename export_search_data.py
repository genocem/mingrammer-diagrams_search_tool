import json
import os
from pathlib import Path

class DiagramsDataExporter:
    def __init__(self, index_file="diagrams.txt", resources_dir="resources"):
        self.index_file = index_file
        self.resources_dir = resources_dir
        self.entries = []
        self.providers = set()
        self.categories = set()
        self.load_index()
    
    def load_index(self):
        try:
            with open(self.index_file, 'r', encoding='utf-8') as f:
                self.entries = [line.strip() for line in f if line.strip()]
            
            for entry in self.entries:
                parts = entry.split('\t')
                path = parts[0]
                path_parts = path.split('.')
                if len(path_parts) >= 4:
                    self.providers.add(path_parts[1])
                    self.categories.add(path_parts[2])
            
            self.providers = sorted(self.providers)
            self.categories = sorted(self.categories)
            
            print(f"Loaded {len(self.entries)} entries")
            print(f"Found {len(self.providers)} providers")
            print(f"Found {len(self.categories)} categories")
            
        except FileNotFoundError:
            print(f"Error: {self.index_file} not found!")
            print("Please run generate_diagrams_index.py first.")
            exit(1)
    
    def parse_entry(self, entry):
        parts = entry.split('\t')
        if len(parts) < 2:
            return None
        
        full_path = parts[0]
        icon_name = parts[1]
        
        path_parts = full_path.split('.')
        if len(path_parts) < 4:
            return None
        
        provider = path_parts[1]
        category = path_parts[2]
        class_name = path_parts[3]
        
        icon_path = self.find_icon_path(provider, category, icon_name)
        
        return {
            'full': full_path,
            'provider': provider,
            'category': category,
            'class': class_name,
            'icon': icon_path,
            'icon_name': icon_name,
            'searchable': f"{provider} {category} {class_name} {full_path}".lower()
        }
    
    def find_icon_path(self, provider, category, icon_name):
        possible_paths = [
            f"resources/{provider}/{category}/{icon_name}",
            f"resources/{provider}/{icon_name}",
            f"resources/onprem/{category}/{icon_name}",
            f"resources/k8s/{category}/{icon_name}",
        ]
        
        for path in possible_paths:
            if os.path.exists(path):
                return path
        
        return None
    
    def export(self, output_file="search_data.json"):
        data = {
            'entries': [self.parse_entry(e) for e in self.entries if self.parse_entry(e)],
            'providers': self.providers,
            'categories': self.categories
        }
        
        with open(output_file, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2)
        
        icons_found = sum(1 for e in data['entries'] if e['icon'])
        print(f"Exported data to {output_file}")
        print(f"Icons found: {icons_found}/{len(data['entries'])}")

if __name__ == "__main__":
    exporter = DiagramsDataExporter()
    exporter.export()