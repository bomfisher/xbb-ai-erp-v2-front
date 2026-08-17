import importlib.util
import json
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPT_PATH = Path(__file__).with_name("scaffold_frontend_page.py")
sys.path.insert(0, str(SCRIPT_PATH.parent))
MODULE_SPEC = importlib.util.spec_from_file_location("scaffold_frontend_page", SCRIPT_PATH)
assert MODULE_SPEC and MODULE_SPEC.loader
scaffold = importlib.util.module_from_spec(MODULE_SPEC)
MODULE_SPEC.loader.exec_module(scaffold)


class ScaffoldFrontendPageTest(unittest.TestCase):
    def test_list_page_template_includes_all_common_list_metadata(self):
        source = scaffold.component_template({
            "module": "purchase",
            "feature": "inbound",
            "pageRole": "ROOT_PAGE",
            "routePath": "/purchase/inbounds",
            "routeName": "purchase-inbound-list",
            "componentPath": "purchase/inbound/create",
            "registryKey": "purchase/inbound/create",
            "businessCode": "PURCHASE_INBOUND",
            "moduleApiName": "purchase",
            "businessName": "purchaseInbound",
            "apiPrefix": "/erp/v1/purchase/purchaseInbound",
            "componentName": "PurchaseInbound",
            "componentFile": "modules/purchase/inbound/PurchaseInboundListPage.vue",
        })

        for token in (
            "ListFilterPanel",
            "ListTableHeaderActions",
            "ListPageFooterActions",
            "ListDataTable",
            "ListPagination",
            "fetchPurchaseInboundListMeta",
            "filterPayload?.list ?? []",
        ):
            self.assertIn(token, source)

    def test_api_template_requests_all_list_metadata_endpoints(self):
        source = scaffold.api_template({
            "module": "purchase",
            "feature": "inbound",
            "pageRole": "ROOT_PAGE",
            "routePath": "/purchase/inbounds",
            "routeName": "purchase-inbound-list",
            "componentPath": "purchase/inbound/create",
            "registryKey": "purchase/inbound/create",
            "businessCode": "PURCHASE_INBOUND",
            "moduleApiName": "purchase",
            "businessName": "purchaseInbound",
            "apiPrefix": "/erp/v1/purchase/purchaseInbound",
            "componentName": "PurchaseInbound",
            "componentFile": "modules/purchase/inbound/PurchaseInboundListPage.vue",
        })

        for endpoint in scaffold.LIST_METADATA_ENDPOINTS:
            self.assertIn(f"/erp/v1/common/list/{endpoint}", source)
        self.assertIn("export type ListBaseVO<T>", source)
        self.assertIn("post<ListBaseVO<Record<string, unknown>>>", source)

    def test_create_only_drawer_uses_public_meta_drawer_and_draft_adapter(self):
        source = scaffold.drawer_template({
            "module": "purchase", "feature": "inbound", "pageRole": "ROOT_PAGE",
            "routePath": "/purchase/inbounds", "routeName": "purchase-inbound-list",
            "componentPath": "purchase/inbound/create", "registryKey": "purchase/inbound/create",
            "businessCode": "PURCHASE_INBOUND", "moduleApiName": "purchase", "businessName": "purchaseInbound",
            "apiPrefix": "/erp/v1/purchase/purchaseInbound",
            "componentName": "PurchaseInbound", "componentFile": "modules/purchase/inbound/PurchaseInboundListPage.vue",
            "draftMode": "CREATE_ONLY",
        })

        for token in ("DynamicMetaFormDrawer", "DynamicFormAdapter", "adapter", "savePurchaseInboundDraft", "fetchPurchaseInboundDraftList", "loadPurchaseInboundDraft"):
            self.assertIn(token, source)
        for token in ("itemFields", "addItemRow", "添加明细"):
            self.assertNotIn(token, source)

    def test_field_metadata_form_sections_enable_grouped_drawer_generation(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            metadata = Path(temp_dir) / "field-metadata.json"
            metadata.write_text(json.dumps({
                "formSections": [{"key": "basic", "title": "基本信息", "order": 10, "fields": ["main.itemNo"]}],
            }), encoding="utf-8")
            self.assertTrue(scaffold.grouped_form_enabled(metadata))

        spec = {
            "module": "masterData", "feature": "demo", "pageRole": "ROOT_PAGE",
            "routePath": "/masterData/demo", "routeName": "master-data-demo-list",
            "componentPath": "masterData/demo/list", "registryKey": "masterData/demo/list",
            "businessCode": "DEMO", "moduleApiName": "masterData", "businessName": "demo",
            "apiPrefix": "/erp/v1/masterData/demo", "componentName": "Demo",
            "componentFile": "modules/masterData/demo/DemoListPage.vue",
        }
        self.assertIn("formSections?: FormSection[]", scaffold.api_template(spec, grouped_form=True))
        self.assertIn("formSections + headList", scaffold.drawer_template(spec, grouped_form=True))

    def test_field_metadata_without_form_sections_uses_default_drawer_generation(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            metadata = Path(temp_dir) / "field-metadata.json"
            metadata.write_text(json.dumps({"fields": []}), encoding="utf-8")
            self.assertFalse(scaffold.grouped_form_enabled(metadata))

    def test_selection_fill_spec_generates_business_adapter_and_api(self):
        spec = {
            "module": "purchase", "feature": "inbound", "pageRole": "ROOT_PAGE",
            "routePath": "/purchase/inbounds", "routeName": "purchase-inbound-list",
            "componentPath": "purchase/inbound/create", "registryKey": "purchase/inbound/create",
            "businessCode": "PURCHASE_INBOUND", "moduleApiName": "purchase", "businessName": "purchaseInbound", "apiPrefix": "/erp/v1/purchase/purchaseInbound",
            "componentName": "PurchaseInbound", "componentFile": "modules/purchase/inbound/PurchaseInboundListPage.vue",
            "selectionFill": "true",
        }

        drawer_source = scaffold.drawer_template(spec)
        api_source = scaffold.api_template(spec)

        self.assertIn("resolvePurchaseInboundSelectionFill", drawer_source)
        self.assertIn("resolveSelectionFill: resolvePurchaseInboundSelectionFill", drawer_source)
        self.assertIn("/erp/v1/purchase/purchaseInbound/selectionFill", api_source)

    def test_spec_requires_camel_case_route_identity(self):
        spec = {
            "module": "purchase", "feature": "inbound", "pageRole": "ROOT_PAGE",
            "routePath": "/purchase/inbounds", "routeName": "purchase-inbound-list",
            "componentPath": "purchase/inbound/create", "registryKey": "purchase/inbound/create",
            "businessCode": "PURCHASE_INBOUND", "moduleApiName": "purchase", "businessName": "purchaseInbound",
            "apiPrefix": "/erp/v1/purchase/inbound", "componentName": "PurchaseInbound",
            "componentFile": "modules/purchase/inbound/PurchaseInboundListPage.vue",
        }
        with self.assertRaisesRegex(ValueError, "apiPrefix"):
            scaffold.validate_spec(spec)


if __name__ == "__main__":
    unittest.main()
