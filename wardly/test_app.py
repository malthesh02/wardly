import os
import subprocess
import sys
import tempfile
import unittest
from datetime import timedelta

tmp = tempfile.TemporaryDirectory()
os.environ["WARDLY_DB"] = tmp.name + "/test.sqlite3"
from app import app, today

url = "/api/patients"
valid = dict(name="Anita Rai", age=0, ward="General", department="Cardiology",
             doctor="Dr. Meera Rao", status="Admitted", gender="Female",
             admissionDate=today().isoformat())


class Tests(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def test_validation(self):
        for key in valid:
            payload = valid.copy()
            del payload[key]
            result = self.client.post(url, json=payload)
            self.assertEqual(result.status_code, 400)
            self.assertIn(key, result.json["fields"])
        for key, values in dict(name=[" ", "A2", "X!", 9], age=[-1,121,True,1.5,"8"],
                                gender=["invalid"], doctor=["invalid"], department=["invalid"],
                                ward=["wrong"], status=["Pending"],
                                admissionDate=["2026-02-30", str(today()+timedelta(days=1))]).items():
            for value in values:
                self.assertIn(key, self.client.post(url, json={**valid,key:value}).json["fields"])
        self.assertEqual(self.client.post(url, data="{").status_code,400)

    def test_lifecycle(self):
        result = self.client.post(url, json=valid)
        self.assertEqual(result.status_code,201)
        path = url + "/" + str(result.json["id"])
        self.assertEqual(self.client.put(path,json={**valid,"age":121}).status_code,400)
        self.assertEqual(self.client.put(path,json={**valid,"age":120}).json["age"],120)
        self.assertEqual(self.client.patch(path+"/discharge").status_code,204)
        subprocess.run([sys.executable, "-c", "from app import app; r=app.test_client().get('/api/patients').json[0]; assert r['age']==120 and r['status']=='Discharged'"],check=True)
        self.assertEqual(self.client.delete(path).status_code,204)
        self.assertEqual(self.client.delete(path).status_code,404)
        self.assertEqual(self.client.get(url).json,[])
