import os
import ast
from pathlib import Path

def find_classes_with_icon(file_path):
    """Parse a Python file and find all classes with _icon attribute."""
    classes_with_icon = []
    
    try:
        with open(file_path, 'r', encoding='utf-8') as f:
            tree = ast.parse(f.read(), filename=file_path)
        
        for node in ast.walk(tree):
            if isinstance(node, ast.ClassDef):
                icon_name = None
                for item in node.body:
                    if isinstance(item, ast.Assign):
                        for target in item.targets:
                            if isinstance(target, ast.Name) and target.id == '_icon':
                                if isinstance(item.value, ast.Constant):
                                    icon_name = item.value.value
                                elif isinstance(item.value, ast.Str):
                                    icon_name = item.value.s
                                break
                    if icon_name:
                        break
                
                if icon_name:
                    classes_with_icon.append({
                        'class': node.name,
                        'icon': icon_name
                    })
    
    except Exception as e:
        print(f"Error parsing {file_path}: {e}")
    
    return classes_with_icon

def generate_diagrams_index(diagrams_dir, output_file):
    """Generate index of all diagram classes with icons."""
    diagrams_path = Path(diagrams_dir)
    results = []
    
    for provider_dir in sorted(diagrams_path.iterdir()):
        if not provider_dir.is_dir() or provider_dir.name.startswith('_'):
            continue
        
        provider = provider_dir.name
        
        for py_file in sorted(provider_dir.glob('*.py')):
            service_category = py_file.stem
            
            classes = find_classes_with_icon(py_file)
            
            for class_info in classes:
                full_path = f"diagrams.{provider}.{service_category}.{class_info['class']}"
                icon_name = class_info['icon']
                results.append(f"{full_path}\t{icon_name}")
    
    with open(output_file, 'w', encoding='utf-8') as f:
        for result in sorted(results):
            f.write(result + '\n')
    
    print(f"Generated {len(results)} entries in {output_file}")
    return results

if __name__ == "__main__":
    diagrams_directory = "diagrams"
    output_filename = "diagrams.txt"
    
    if not os.path.exists(diagrams_directory):
        print(f"Error: {diagrams_directory} directory not found!")
        print("Please ensure you have the diagrams folder in the current directory.")
        exit(1)
    
    generate_diagrams_index(diagrams_directory, output_filename)