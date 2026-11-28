import time
import sys
from fastapi import APIRouter
import json

def patch_project_adapter():
    from adapters.project_adapter import ProjectAdapter
    from adapters.odoo_client import get_odoo_client
    
    old_get_all_projects = ProjectAdapter.get_all_projects
    
    def get_all_projects_profiled(self, search: str = None, status: str = None, **kwargs):
        print("--- PROFILING get_all_projects ---")
        t0 = time.perf_counter()
        
        result = old_get_all_projects(self, search=search, status=status, **kwargs)
        
        t1 = time.perf_counter()
        print(f"Total time in adapter: {t1 - t0:.4f}s")
        print("----------------------------------")
        
        return result

        
    ProjectAdapter.get_all_projects = get_all_projects_profiled

import threading
def patch_fastapi():
    patch_project_adapter()
    print("Patched ProjectAdapter. Ready for requests.")
