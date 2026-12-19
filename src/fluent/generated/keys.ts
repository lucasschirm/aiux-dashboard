import '@servicenow/sdk/global'

declare global {
    namespace Now {
        namespace Internal {
            interface Keys extends KeysRegistry {
                explicit: {
                    'aiux-color-swatch|dashboard-boilerplate': {
                        table: 'sys_aix_color_swatch'
                        id: '40e82f5529cb93a41b4aaaeac0634c92'
                    }
                    'aiux-experience-page-rel|x-2350307-dashboar-dashboard-boilerplate-home-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: '84ca8e2ed94ae25a629150fc1b8b0639'
                    }
                    'aiux-experience-page-rel|x-2350307-dashboar-dashboard-boilerplate-incidents-page': {
                        table: 'sys_aix_experience_page_rel'
                        id: 'd05805f9a96b6689da8fce17931ecd40'
                    }
                    'aiux-experience-prop|appHeadCss': {
                        table: 'sys_aix_experience_properties'
                        id: '4ad9061e520c5539817e6513b21f9886'
                    }
                    'aiux-experience-prop|appPlatform': {
                        table: 'sys_aix_experience_properties'
                        id: '477165498d054f980b1508f336f0a5d0'
                    }
                    'aiux-experience-prop|appTailwindCss': {
                        table: 'sys_aix_experience_properties'
                        id: 'dc94abf99c820a4e563da793f7697f8e'
                    }
                    'aiux-experience|dashboard-boilerplate': {
                        table: 'sys_aix_experience'
                        id: '774d7af557c0e509423e0526c2e1282f'
                    }
                    'aiux-layout-widget|lifecycle': {
                        table: 'sys_aix_widget'
                        id: 'f2010a86dc4abc0a241ef7e1d6f7a22a'
                    }
                    'aiux-page-widget|x-2350307-dashboar-dashboard-boilerplate-home-page': {
                        table: 'sys_aix_widget'
                        id: '30790f30f5d1afd11bb8470188470370'
                    }
                    'aiux-page-widget|x-2350307-dashboar-dashboard-boilerplate-incidents-page': {
                        table: 'sys_aix_widget'
                        id: '4ab2c6fd51ccb4cb2456f973bd4dc64c'
                    }
                    'aiux-page|x-2350307-dashboar-dashboard-boilerplate-home-page': {
                        table: 'sys_aix_page'
                        id: '9f3929c4932967a4da0d67838b878f33'
                    }
                    'aiux-page|x-2350307-dashboar-dashboard-boilerplate-incidents-page': {
                        table: 'sys_aix_page'
                        id: 'ac107bdf695e4e7acc943a26b328904b'
                    }
                    'aiux-project|x-2350307-dashboar-dashboard-boilerplate': {
                        table: 'sys_aix_project'
                        id: '18716b910164c39087708f43090a5e8b'
                    }
                    'aiux-theme|dashboard-boilerplate': {
                        table: 'sys_aix_theme'
                        id: 'd86c89fe81bf85f578efd7df28e845c3'
                    }
                    'aiux-widget|x-2350307-dashboar-dashboard-boilerplate-hello-world': {
                        table: 'sys_aix_widget'
                        id: '57ec3a72b0e074eeedfd53a4b7d8ac85'
                    }
                    'aiux-widget|x-2350307-dashboar-dashboard-boilerplate-status-card': {
                        table: 'sys_aix_widget'
                        id: '140441c7e3ce7a4bbde9d99942825195'
                    }
                    bom_json: {
                        table: 'sys_module'
                        id: 'ee89722b6b8b4469bdee8ad0f15a75f5'
                    }
                    package_json: {
                        table: 'sys_module'
                        id: 'c039a55ebc434140b27b0418b0b89320'
                    }
                    'sys-analytics-app|dashboard-boilerplate': {
                        table: 'sys_analytics_app'
                        id: '3f4b4d2805d4893a42ed48335d7f8a3a'
                    }
                }
                composite: [
                    {
                        table: 'sn_glider_source_artifact'
                        id: '26ad693e681749a89dc10c113ea13211'
                        key: {
                            name: 'aiux-source 18716b910164c39087708f43090a5e8b'
                        }
                    },
                    {
                        table: 'sn_glider_source_artifact_m2m'
                        id: '9904f5ec09704d49a6a18ca82ac3143e'
                        key: {
                            application_file: '18716b910164c39087708f43090a5e8b'
                            source_artifact: '26ad693e681749a89dc10c113ea13211'
                        }
                    },
                ]
            }
        }
    }
}
