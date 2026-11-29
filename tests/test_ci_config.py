"""Checks the GitLab pipeline: offline validation on every pipeline, then on-demand deploy and cleanup jobs that sign
in to Azure with GitLab OIDC and Microsoft Entra workload identity federation, without a stored secret."""

from pathlib import Path
import unittest

import yaml


ROOT = Path(__file__).resolve().parents[1]


class GitLabPipelineTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.text = (ROOT / ".gitlab-ci.yml").read_text()
        cls.pipeline = yaml.safe_load(cls.text)

    def test_validates_before_it_deploys(self):
        self.assertEqual(self.pipeline["stages"], ["validate", "deploy", "cleanup"])
        self.assertEqual(self.pipeline["validate"]["stage"], "validate")
        self.assertIn("tests/Invoke-Validation.ps1", " ".join(self.pipeline["validate"]["script"]))
        self.assertIn("unittest", " ".join(self.pipeline["python-tests"]["script"]))

    def test_deploys_and_cleans_up_on_demand_with_workload_identity_federation(self):
        for job in ("deploy", "cleanup"):
            definition = self.pipeline[job]
            self.assertIn("AZURE_FEDERATED_TOKEN", definition["id_tokens"])
            login = " ".join(definition["before_script"])
            self.assertIn("--federated-token", login)
            self.assertIn("$AZURE_FEDERATED_TOKEN", login)
            self.assertTrue(all(rule.get("when") == "manual" for rule in definition["rules"]))
        self.assertIn("deploy.ps1", " ".join(self.pipeline["deploy"]["script"]))
        self.assertIn("cleanup.ps1", " ".join(self.pipeline["cleanup"]["script"]))

    def test_stores_no_secret(self):
        lowered = self.text.lower()
        for marker in ("client-secret", "--password", "glpat-", "-----begin"):
            self.assertNotIn(marker, lowered)


if __name__ == "__main__":
    unittest.main()
