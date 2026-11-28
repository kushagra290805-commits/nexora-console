"""F13: actual extracted read adapter + canonical validator, synthetic ORM/RPC.

Run directly. No backend/Odoo imports, registry, HTTP, real records or writes.
"""
import ast
from copy import deepcopy
from pathlib import Path
from types import SimpleNamespace
from typing import Any, Dict, List, Optional
import unittest

ROOT = Path(__file__).resolve().parents[3]


class ValidationError(Exception):
    pass


def owner(relative, name, bindings):
    path = ROOT / relative
    tree = ast.parse(path.read_text(encoding='utf-8-sig'))
    definition = next(node for node in tree.body if isinstance(node, ast.ClassDef) and node.name == name)
    definition.bases = []
    for node in definition.body:
        if isinstance(node, ast.FunctionDef):
            node.decorator_list = []
    namespace = dict(Any=Any, Dict=Dict, List=List, Optional=Optional, **bindings)
    exec(compile(ast.fix_missing_locations(ast.Module(body=[definition], type_ignores=[])), str(path), 'exec'), namespace)
    return namespace[name]


Service = owner('custom-addons/agency/nexora_studio/services/builder_configuration_service.py',
                'BuilderConfigurationService', {'ValidationError': ValidationError, '_': lambda text: text})


def config(identifier=101, version='1.0.0', status='draft'):
    return dict(id=identifier, name='SIMULATED configuration', configuration_uuid='SIMULATED',
                semantic_version=version, status=status, environment='development', description='SIMULATED')


class ReadOnlyRecord:
    def __init__(self, values):
        object.__setattr__(self, 'values', values)

    def __getattr__(self, name):
        return self.values.get(name)

    def __setattr__(self, name, value):
        raise AssertionError('Configuration mutation forbidden')


class Client:
    def __init__(self, records):
        self.records = records
        self.calls = []
        self.outcome = 'CANONICAL'

    def search_read(self, model, domain, fields, order):
        assert model == 'nexora.builder_configuration'
        self.calls.append(('read_list', deepcopy(domain)))
        return deepcopy(self.records)

    def read(self, model, ids, fields):
        assert model == 'nexora.builder_configuration'
        self.calls.append(('read_detail', list(ids)))
        return [deepcopy(record) for record in self.records if record['id'] in ids]

    def call(self, model, method, args):
        assert (model, method) == ('nexora.builder_configuration_service', 'validate_configuration')
        self.calls.append(('validate_read_only', list(args)))
        if isinstance(self.outcome, Exception):
            raise self.outcome
        if self.outcome != 'CANONICAL':
            return self.outcome
        values = next(record for record in self.records if record['id'] == args[0])
        service = Service()
        service.env = {'nexora.builder_configuration': SimpleNamespace(browse=lambda _: ReadOnlyRecord(values))}
        try:
            return service.validate_configuration(args[0])
        except ValidationError as exc:
            # Existing OdooClient retains JSON-RPC error data in args[0].
            raise Exception({'name': 'odoo.exceptions.ValidationError', 'message': str(exc),
                             'debug': 'SIMULATED PRIVATE TRACE MUST NOT BE PROJECTED'}) from None


def adapter(client):
    return owner('nexora-console/backend/adapters/builder_configuration_adapter.py',
                 'BuilderConfigurationAdapter', {'get_odoo_client': lambda: client})()


class ConfigurationSelectionMetadataTests(unittest.TestCase):
    def test_version_one_point_zero_projects_actual_canonical_rejection(self):
        client = Client([config(version='1.0')])
        result = adapter(client).get_all()[0]
        self.assertEqual(result['semanticVersion'], '1.0')
        self.assertEqual(result['metadataValidation'], {
            'status': 'invalid', 'reason': 'Semantic version must follow X.Y.Z format (e.g., 1.0.0).'})
        self.assertNotIn('PRIVATE', str(result))
        self.assertEqual(client.calls, [('read_list', []), ('validate_read_only', [101])])

    def test_canonical_metadata_policy_does_not_require_locked_state(self):
        for state in ('draft', 'locked', 'archived'):
            with self.subTest(state=state):
                client = Client([config(status=state)])
                result = adapter(client).get_all()[0]
                self.assertEqual(result['status'], state)
                self.assertEqual(result['metadataValidation'], {'status': 'valid'})

    def test_canonical_accepted_version_spellings_are_not_reparsed_by_projection(self):
        for version in ('01.002.0003', '1.٢.3'):
            with self.subTest(version=version):
                client = Client([config(version=version)])
                dto = adapter(client).get_all()[0]
                self.assertEqual(dto['semanticVersion'], version)
                self.assertEqual(dto['metadataValidation'], {'status': 'valid'})

    def test_invalid_version_rejected_regardless_of_lifecycle_state(self):
        for state in ('draft', 'locked', 'archived'):
            with self.subTest(state=state):
                client = Client([config(version='1.0', status=state)])
                self.assertEqual(adapter(client).get_all()[0]['metadataValidation']['status'], 'invalid')

    def test_incomplete_source_metadata_is_unknown_without_invented_defaults(self):
        for field in ('name', 'semantic_version', 'environment'):
            with self.subTest(field=field):
                record = config()
                del record[field]
                client = Client([record])
                dto = adapter(client).get_all()[0]
                self.assertEqual(dto['metadataValidation']['status'], 'unknown')
                self.assertEqual(client.calls, [('read_list', [])])
                if field == 'semantic_version':
                    self.assertEqual(dto['semanticVersion'], '')
                if field == 'environment':
                    self.assertEqual(dto['environment'], '')

    def test_unexpected_validation_acknowledgements_are_unknown(self):
        for result in (None, False, 1, {}, {'status': 'success'}):
            with self.subTest(result=result):
                client = Client([config()]); client.outcome = result
                self.assertEqual(adapter(client).get_all()[0]['metadataValidation']['status'], 'unknown')

    def test_transport_access_or_untyped_rejection_remains_unknown(self):
        for failure in (RuntimeError('SIMULATED network failure'),
                        Exception({'name': 'odoo.exceptions.AccessError', 'message': 'SIMULATED'}),
                        Exception('Semantic version must follow X.Y.Z format (e.g., 1.0.0).')):
            with self.subTest(failure=type(failure).__name__):
                client = Client([config()]); client.outcome = failure
                self.assertEqual(adapter(client).get_all()[0]['metadataValidation']['status'], 'unknown')

    def test_unsafe_validation_details_are_not_exposed(self):
        for message in ('SIMULATED\nTraceback SECRET', 'x' * 301, None):
            with self.subTest(message_type=type(message).__name__):
                client = Client([config()])
                client.outcome = Exception({'name': 'odoo.exceptions.ValidationError', 'message': message})
                dto = adapter(client).get_all()[0]['metadataValidation']
                self.assertEqual(dto['status'], 'invalid')
                self.assertNotIn('SECRET', dto['reason'])
                self.assertLess(len(dto['reason']), 200)

    def test_existing_detail_read_uses_same_validation_and_missing_stays_missing(self):
        client = Client([config()]); projection = adapter(client)
        self.assertEqual(projection.get_by_id(101)['metadataValidation'], {'status': 'valid'})
        self.assertIsNone(projection.get_by_id(999))
        self.assertEqual(client.calls, [('read_detail', [101]), ('validate_read_only', [101]), ('read_detail', [999])])

    def test_list_failure_propagates_as_read_failure(self):
        client = Client([])
        def fail(*args, **kwargs):
            raise RuntimeError('SIMULATED read error')
        client.search_read = fail
        with self.assertRaisesRegex(RuntimeError, 'read error'):
            adapter(client).get_all()

    def test_historical_metadata_is_retained_without_write_or_lifecycle_calls(self):
        record = config(version='1.0', status='locked')
        before = deepcopy(record)
        client = Client([record])
        dto = adapter(client).get_all(status='locked')[0]
        self.assertEqual(record, before)
        self.assertEqual(dto['id'], '101')
        self.assertEqual(dto['semanticVersion'], '1.0')
        self.assertEqual(dto['status'], 'locked')
        self.assertEqual(client.calls, [('read_list', [['status', '=', 'locked']]), ('validate_read_only', [101])])
        self.assertEqual(adapter(client)._to_dto(record)['metadataValidation'], {'status': 'unknown'})


if __name__ == '__main__':
    unittest.main(verbosity=2)
