import time
import sys
from fastapi import APIRouter
import json

def patch_project_adapter():
    from adapters.project_adapter import ProjectAdapter
    from adapters.odoo_client import get_odoo_client
    
    old_get_all_projects = ProjectAdapter.get_all_projects
    
    def get_all_projects_profiled(self, search: str = None, status: str = None):
        print("--- PROFILING get_all_projects ---")
        t0 = time.perf_counter()
        
        t_client0 = time.perf_counter()
        client = get_odoo_client()
        t_client1 = time.perf_counter()
        
        domain = []
        if search:
            domain.append(['name', 'ilike', search])
        if status:
            domain.append(['status', '=', status])
            
        t_search_read0 = time.perf_counter()
        records = client.search_read(self.MODEL, domain, self.FIELDS, order='create_date desc')
        t_search_read1 = time.perf_counter()
        
        t_count0 = time.perf_counter()
        total = client.count(self.MODEL, domain)
        t_count1 = time.perf_counter()
        
        t_dto0 = time.perf_counter()
        data = [self._to_dto(r) for r in records]
        t_dto1 = time.perf_counter()
        
        t1 = time.perf_counter()
        
        print(f"1. get_odoo_client: {t_client1 - t_client0:.4f}s")
        print(f"2. search_read: {t_search_read1 - t_search_read0:.4f}s")
        print(f"3. count: {t_count1 - t_count0:.4f}s")
        print(f"4. dto: {t_dto1 - t_dto0:.4f}s")
        print(f"Total time in adapter: {t1 - t0:.4f}s")
        print("----------------------------------")
        
        return {'data': data, 'total': total}
        
    ProjectAdapter.get_all_projects = get_all_projects_profiled

import threading
def patch_fastapi():
    patch_project_adapter()
    print("Patched ProjectAdapter. Ready for requests.")
