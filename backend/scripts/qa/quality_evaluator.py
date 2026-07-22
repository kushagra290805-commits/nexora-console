import os
import re

class QualityEvaluator:
    def __init__(self, workspace_path: str):
        self.workspace_path = workspace_path
        
    def evaluate(self) -> dict:
        """
        Evaluate the generated project quality heuristically.
        Returns a score (0-100) and details.
        """
        if not os.path.exists(self.workspace_path):
            return {"score": 0, "details": "Workspace not found."}
            
        score = 100
        penalties = []
        
        # 1. Check for basic project structure
        expected_files = ['package.json', 'index.html', 'src/App.jsx', 'src/index.css']
        for file in expected_files:
            if not os.path.exists(os.path.join(self.workspace_path, file)):
                score -= 10
                penalties.append(f"Missing essential file: {file}")
                
        # 2. Check accessibility (a11y) & SEO heuristically
        index_path = os.path.join(self.workspace_path, 'index.html')
        if os.path.exists(index_path):
            with open(index_path, 'r', encoding='utf-8') as f:
                content = f.read()
                if '<title>' not in content or '<title></title>' in content:
                    score -= 5
                    penalties.append("Missing or empty <title> tag in index.html (SEO)")
                if '<meta name="description"' not in content:
                    score -= 5
                    penalties.append("Missing meta description (SEO)")
                if '<html lang=' not in content:
                    score -= 5
                    penalties.append("Missing lang attribute in <html> tag (A11y)")
                    
        # 3. Check for placeholder broken links
        for root, _, files in os.walk(self.workspace_path):
            for file in files:
                if file.endswith(('.jsx', '.tsx', '.html')):
                    with open(os.path.join(root, file), 'r', encoding='utf-8') as f:
                        content = f.read()
                        if 'href="#"' in content or "href='#'" in content:
                            score -= 2
                            penalties.append(f"Found placeholder link href='#' in {file}")
                            
        score = max(0, score)
        return {
            "score": score,
            "penalties": penalties,
            "status": "PASS" if score >= 85 else "FAIL"
        }
