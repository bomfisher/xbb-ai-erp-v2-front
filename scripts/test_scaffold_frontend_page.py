import importlib.util
import sys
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
            "apiPrefix": "/erp/v1/purchase/inbound",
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
            "apiPrefix": "/erp/v1/purchase/inbound",
            "componentName": "PurchaseInbound",
            "componentFile": "modules/purchase/inbound/PurchaseInboundListPage.vue",
        })

        for endpoint in scaffold.LIST_METADATA_ENDPOINTS:
            self.assertIn(f"/erp/v1/common/list/{endpoint}", source)
        self.assertIn("export type ListBaseVO<T>", source)
        self.assertIn("post<ListBaseVO<Record<string, unknown>>>", source)

    def test_create_only_drawer_uses_head_list_and_draft_but_edit_does_not_show_draft_actions(self):
        source = scaffold.drawer_template({
            "module": "purchase", "feature": "inbound", "pageRole": "ROOT_PAGE",
            "routePath": "/purchase/inbounds", "routeName": "purchase-inbound-list",
            "componentPath": "purchase/inbound/create", "registryKey": "purchase/inbound/create",
            "businessCode": "PURCHASE_INBOUND", "apiPrefix": "/erp/v1/purchase/inbound",
            "componentName": "PurchaseInbound", "componentFile": "modules/purchase/inbound/PurchaseInboundListPage.vue",
            "draftMode": "CREATE_ONLY",
        })

        for token in ("headList", "DynamicFormSection", "generated-form-drawer__content", "savePurchaseInboundDraft", "fetchPurchaseInboundDraftList", "loadPurchaseInboundDraft", "v-if=\"isCreate\""):
            self.assertIn(token, source)
        for token in ("itemFields", "addItemRow", "添加明细"):
            self.assertNotIn(token, source)


if __name__ == "__main__":
    unittest.main()
