import http.client
from http.server import ThreadingHTTPServer
import json
import threading
import time
import unittest

from companion.server import Handler, State, equipped, ORIGIN, HOST, WEAPON_CATALOG

def gsi(weapon, state="active", steamid="123"):
    return {"auth":{"token":"test-token"},"provider":{"appid":730,"steamid":"123"},
            "player":{"steamid":steamid,"weapons":{"weapon_0":{"name":weapon,"state":state}}}}

class TestCompanion(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server=ThreadingHTTPServer(("127.0.0.1",0),Handler)
        cls.server.state=State("test-token")
        threading.Thread(target=cls.server.state.pump,daemon=True).start()
        threading.Thread(target=cls.server.serve_forever,daemon=True).start()
    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
    def connect(self):
        return http.client.HTTPConnection(*self.server.server_address,timeout=4)
    def request(self,method,path,body=None,headers=None):
        c=self.connect()
        try:
            c.request(method,path,body,headers or {"Host":HOST})
            r=c.getresponse()
            return r.status,r.read()
        finally:
            c.close()
    def test_gsi_filter(self):
        self.assertIsNone(equipped(gsi("weapon_ak47",steamid="456")))
        self.assertIsNone(equipped(gsi("weapon_ak47","holstered")))
        self.assertIsNone(equipped(gsi("weapon_knife")))
        self.assertIsNone(equipped(gsi("weapon_flashbang")))
        self.assertIsNone(equipped(gsi("weapon_c4")))
        self.assertIsNone(equipped({}))
        self.assertEqual(equipped(gsi("weapon_m4a1_silencer","reloading")),"weapon_m4a1_silencer")
    def test_all_catalog_weapons(self):
        for weapon in WEAPON_CATALOG["labels"]:
            with self.subTest(weapon=weapon):
                self.assertEqual(equipped(gsi(weapon)),weapon)
        for alternate, canonical in WEAPON_CATALOG["aliases"].items():
            with self.subTest(alternate=alternate):
                self.assertEqual(equipped(gsi(alternate)),canonical)
    def test_server_and_stream(self):
        self.assertEqual(self.request("GET","/?companion=1")[0],200)
        self.assertEqual(self.request("GET","/events",headers={"Host":HOST,"Origin":"https://unrelated.example"})[0],403)
        self.assertEqual(self.request("GET","/",headers={"Host":"other.example"})[0],403)
        self.assertEqual(self.request("POST","/gsi",b'{"auth":{"token":"incorrect"}}')[0],403)
        c=self.connect()
        self.addCleanup(c.close)
        c.request("GET","/events",headers={"Host":HOST,"Origin":ORIGIN})
        response=c.getresponse()
        self.addCleanup(response.close)
        self.assertEqual(response.status,200)
        def next_message():
            while True:
                line=response.readline()
                if not line: self.fail("EventSource ended before next event")
                if line.startswith(b"data: "): return json.loads(line[6:])
        self.assertEqual(next_message(),{"type":"capture","ready":False})
        self.assertEqual(next_message(),{"type":"weapon","weapon":None})
        self.assertEqual(next_message(),{"type":"buttons","buttons":[]})
        for weapon in ("weapon_ak47","weapon_m4a1","weapon_m4a1_silencer","weapon_awp","weapon_glock","weapon_knife"):
            self.assertEqual(self.request("POST","/gsi",json.dumps(gsi(weapon)))[0],204)
            self.assertEqual(next_message(),{"type":"weapon","weapon":weapon if weapon!="weapon_knife" else None})
        self.server.state.motion(30,-15,False)
        self.assertEqual(next_message(),{"type":"motion","points":[[30,-15,False]]})
        self.server.state.motion(-4,25,True)
        self.assertEqual(next_message(),{"type":"motion","points":[[-4,25,True]]})
        self.server.state.set_weapon("weapon_ak47")
        self.assertEqual(next_message()["weapon"],"weapon_ak47")
        with self.server.state.lock: self.server.state.updated=time.monotonic()-6
        self.assertEqual(next_message(),{"type":"weapon","weapon":None})
